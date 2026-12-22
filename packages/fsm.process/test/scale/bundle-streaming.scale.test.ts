// Run bundles stream (statewalker-fsm#410): `RunVcs.bundle` writes the header and the pack as the
// stream is read, `unbundle` takes the pack into the repository as it comes, and a run copy carries
// the bundle in frames. A run repository whose pack is several times the memory budget is bundled
// into an archive file and loaded back from it, and carried through a run copy, while the retained
// memory (heap and array buffers, after a collection) is sampled: its peak above the level before
// stays within the budget, whatever the pack's size. On demand (`pnpm test:scale`): it builds a
// 100 MiB repository.
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setFlagsFromString } from "node:v8";
import { runInNewContext } from "node:vm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { webrunVcs } from "../../src/adapters/vcs/index.ts";
import { decodeRunCopy, encodeRunCopy } from "../../src/durable-object/run-calls.ts";
import { nodeRunStore } from "../../src/node/index.ts";

const MiB = 1024 * 1024;
/**
 * Files of random (incompressible) bytes under the 1 MiB LFS threshold, one version each (never
 * delta-searched): the pack is about FILES * FILE_SIZE.
 */
const FILES = 160;
const FILE_SIZE = 640 * 1024;
const PACK_SIZE = FILES * FILE_SIZE;
/** What a bundle's stream may retain at its peak. */
const BUDGET = 24 * MiB;

setFlagsFromString("--expose-gc");
const gc = runInNewContext("gc") as () => void;

/** Retained memory after a full collection. */
function retained(): number {
  gc();
  const usage = process.memoryUsage();
  return usage.heapUsed + usage.arrayBuffers;
}

/** Samples {@link retained} every `every` calls: the peak above the level at its start. */
function memoryProbe(every = 32) {
  const base = retained();
  let calls = 0;
  let peak = 0;
  return {
    sample() {
      if (calls++ % every === 0) peak = Math.max(peak, retained() - base);
    },
    get peak() {
      peak = Math.max(peak, retained() - base);
      return peak;
    },
  };
}

/** `size` pseudo-random bytes (xorshift32). */
function randomBytes(seed: number, size: number): Uint8Array {
  const out = new Uint8Array(size);
  const words = new Uint32Array(out.buffer, 0, size >>> 2);
  let x = (seed * 2 + 1) >>> 0;
  for (let i = 0; i < words.length; i++) {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    words[i] = x >>> 0;
  }
  return out;
}

/** The stream, sampled at each chunk. */
async function* sampled(stream: AsyncIterable<Uint8Array>, probe: { sample(): void }) {
  for await (const chunk of stream) {
    probe.sample();
    yield chunk;
  }
}

let root = "";
let head = "";
beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), "fsm-bundle-streaming-"));
  const store = nodeRunStore(join(root, "source"));
  const repo = await webrunVcs({ reflog: false }).open(store.files, "/runs/r1");
  const paths: string[] = [];
  for (let i = 0; i < FILES; i++) {
    const path = `instances/root/data/${String(i).padStart(3, "0")}.bin`;
    await store.files.write(`/runs/r1/${path}`, [randomBytes(i, FILE_SIZE)]);
    paths.push(path);
  }
  head = await repo.commit({ paths, message: "large", time: Date.UTC(2026, 0, 1) });
}, 300_000);
afterAll(() => rm(root, { recursive: true, force: true }), 120_000);

describe("run bundles stream", () => {
  const vcs = webrunVcs({ reflog: false });
  const source = () => nodeRunStore(join(root, "source")).files;

  it("into an archive file and back, holding no more than the budget", async () => {
    const archive = nodeRunStore(join(root, "archive")).files;
    const writing = memoryProbe();
    let written = 0;
    const bundle = (await vcs.bundle?.(source(), "/runs/r1"))?.bundle;
    if (!bundle) throw new Error("no bundle");
    await archive.write(
      "/r1.bundle",
      (async function* () {
        for await (const chunk of sampled(bundle, writing)) {
          written += chunk.length;
          yield chunk;
        }
      })(),
    );
    const writePeak = writing.peak;
    expect(written).toBeGreaterThan(PACK_SIZE);
    expect(writePeak).toBeLessThan(BUDGET);

    const into = nodeRunStore(join(root, "reloaded")).files;
    const reading = memoryProbe();
    const loaded = await vcs.unbundle?.(
      into,
      "/runs/r1",
      sampled(archive.read("/r1.bundle"), reading),
    );
    const readPeak = reading.peak;
    expect(loaded).toBe(head);
    expect(readPeak).toBeLessThan(BUDGET);
    expect((await vcs.read(into, "/runs/r1"))?.folder).toBe("/runs/r1");
  }, 300_000);

  it("through a run copy, holding no more than the budget", async () => {
    const probe = memoryProbe();
    const bundle = (await vcs.bundle?.(source(), "/runs/r1"))?.bundle;
    if (!bundle) throw new Error("no bundle");
    const body = encodeRunCopy({
      bundle: sampled(bundle, probe),
      working: (async function* () {})(),
    });
    const copy = await decodeRunCopy(body);
    const into = nodeRunStore(join(root, "copied")).files;
    const loaded = await vcs.unbundle?.(into, "/runs/r1", sampled(copy.bundle, probe));
    for await (const _ of copy.working) {
      // none
    }
    expect(loaded).toBe(head);
    expect(probe.peak).toBeLessThan(BUDGET);
  }, 300_000);
});

// LFS objects beside the bundle (statewalker-fsm#411): files over the 1 MiB LFS threshold,
// totalling more than the budget, archived one file each and loaded back, and carried through a
// run copy, each streamed from the LFS store into the other's.
describe("run bundles' LFS objects stream", () => {
  const LFS_FILES = 8;
  const LFS_SIZE = 6 * MiB;
  const vcs = webrunVcs({ reflog: false });
  let lfsRoot = "";
  let lfsHead = "";
  beforeAll(async () => {
    lfsRoot = await mkdtemp(join(tmpdir(), "fsm-bundle-lfs-"));
    const store = nodeRunStore(join(lfsRoot, "source"));
    const repo = await vcs.open(store.files, "/runs/r1");
    const paths: string[] = [];
    for (let i = 0; i < LFS_FILES; i++) {
      const path = `instances/root/data/${i}.bin`;
      await store.files.write(`/runs/r1/${path}`, [randomBytes(1000 + i, LFS_SIZE)]);
      paths.push(path);
    }
    lfsHead = await repo.commit({ paths, message: "lfs", time: Date.UTC(2026, 0, 1) });
  }, 300_000);
  afterAll(() => rm(lfsRoot, { recursive: true, force: true }), 120_000);

  it("into archive files and back, holding no more than the budget", async () => {
    const source = nodeRunStore(join(lfsRoot, "source")).files;
    const archive = nodeRunStore(join(lfsRoot, "archive")).files;
    const probe = memoryProbe(8);
    const written = await vcs.bundle?.(source, "/runs/r1");
    if (!written) throw new Error("no bundle");
    await archive.write("/r1.bundle", sampled(written.bundle, probe));
    const oids: string[] = [];
    let lfsBytes = 0;
    for await (const { oid, content } of written.lfs) {
      await archive.write(
        `/r1.lfs/${oid}`,
        (async function* () {
          for await (const chunk of sampled(content, probe)) {
            lfsBytes += chunk.length;
            yield chunk;
          }
        })(),
      );
      oids.push(oid);
    }
    expect(oids).toHaveLength(LFS_FILES);
    expect(lfsBytes).toBe(LFS_FILES * LFS_SIZE);
    const into = nodeRunStore(join(lfsRoot, "reloaded")).files;
    const loaded = await vcs.unbundle?.(
      into,
      "/runs/r1",
      sampled(archive.read("/r1.bundle"), probe),
      oids.map((oid) => ({ oid, content: sampled(archive.read(`/r1.lfs/${oid}`), probe) })),
    );
    expect(loaded).toBe(lfsHead);
    expect(probe.peak).toBeLessThan(BUDGET);
  }, 300_000);

  it("through a run copy, holding no more than the budget", async () => {
    const source = nodeRunStore(join(lfsRoot, "source")).files;
    const probe = memoryProbe(8);
    const written = await vcs.bundle?.(source, "/runs/r1");
    if (!written) throw new Error("no bundle");
    const copy = await decodeRunCopy(
      encodeRunCopy({
        bundle: sampled(written.bundle, probe),
        lfs: (async function* () {
          for await (const object of written.lfs) {
            yield { ...object, content: sampled(object.content, probe) };
          }
        })(),
        working: (async function* () {})(),
      }),
    );
    const into = nodeRunStore(join(lfsRoot, "copied")).files;
    const loaded = await vcs.unbundle?.(into, "/runs/r1", sampled(copy.bundle, probe), copy.lfs);
    for await (const _ of copy.working) {
      // none
    }
    expect(loaded).toBe(lfsHead);
    expect(probe.peak).toBeLessThan(BUDGET);
  }, 300_000);
});
