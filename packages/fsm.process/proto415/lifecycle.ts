// statewalker/statewalker-fsm#415 prototype "lifecycle" (throwaway, never merged): where a lazy
// alternative's absent objects come from once its original is archived or deleted, and what
// making an incomplete alternative complete costs. In-process, Node, one run store per "object"
// (folders under one root), the git layer of fsm.process (webrun-vcs through the run store's
// adapter), with the Durable Object memory profile.
//
//   tsx --conditions=source --expose-gc proto415/lifecycle.ts seed <S|M|L>
//   tsx --conditions=source --expose-gc proto415/lifecycle.ts <experiment> <S|M|L>
//
// experiments: baseline | partial | l1 | l2 | l3
import { execFileSync } from "node:child_process";
import { existsSync, rmSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import {
  importPack,
  listObjects,
  type PromisorFetcher,
  writePack,
  writePackIndexV2,
} from "@statewalker/vcs-core";
import { createGitFilesBackend } from "@statewalker/vcs-store-files";
import { webrunVcs } from "../src/adapters/vcs/index.ts";
import { parseBundle } from "../src/adapters/vcs/bundle.ts";
import { scopedFiles } from "../src/adapters/vcs/webrun-vcs.ts";
import { DURABLE_OBJECT_MEMORY_PROFILE } from "../src/durable-object/memory-profile.ts";
import { nodeRunStore } from "../src/node/run-store.ts";

const MiB = 1024 * 1024;
const ROOT = process.env.PROTO_ROOT ?? "/tmp/claude-0/s/388257914651/scratchpad/415/lifecycle-data";
const PROFILE = DURABLE_OBJECT_MEMORY_PROFILE.vcs;
const vcs = webrunVcs({ reflog: false, memory: PROFILE });

/** Run sizes: commits, files rewritten per commit, slots (paths) they rotate over. */
const SIZES = {
  S: { commits: 12, perCommit: 1, slots: 4 },
  M: { commits: 30, perCommit: 2, slots: 4 },
  L: { commits: 60, perCommit: 4, slots: 8 },
} as const;
type Size = keyof typeof SIZES;
const FILE_SIZE = 640 * 1024; // incompressible, under the 1 MiB LFS threshold: in the pack
const POINT = 0.75; // the restart point: this share of the commits

function randomBytes(seed: number, size: number): Uint8Array {
  const out = new Uint8Array(size);
  const words = new Uint32Array(out.buffer, 0, size >>> 2);
  let x = (seed * 2 + 1) >>> 0 || 1;
  for (let i = 0; i < words.length; i++) {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    words[i] = x >>> 0;
  }
  return out;
}

// ---------------------------------------------------------------------------------------------
// Measuring

type Counters = { reads: number; readBytes: number; writes: number; writeBytes: number };
const newCounters = (): Counters => ({ reads: 0, readBytes: 0, writes: 0, writeBytes: 0 });

let peak = { heap: 0, all: 0, rss: 0 };
function sample() {
  const m = process.memoryUsage();
  if (m.heapUsed > peak.heap) peak.heap = m.heapUsed;
  const all = m.heapUsed + m.arrayBuffers;
  if (all > peak.all) peak.all = all;
  if (m.rss > peak.rss) peak.rss = m.rss;
}

/** A run store's files, counted: each read call is a range read (an R2 GET, a SQL query). */
function counted<T extends ReturnType<typeof nodeRunStore>["files"]>(files: T, c: Counters): T {
  return new Proxy(files, {
    get(target, prop, receiver) {
      const value = Reflect.get(target, prop, receiver);
      if (prop === "read") {
        return (path: string, options?: unknown) => {
          c.reads++;
          const it = (value as (p: string, o?: unknown) => AsyncIterable<Uint8Array>).call(
            target,
            path,
            options,
          );
          return (async function* () {
            for await (const chunk of it) {
              c.readBytes += chunk.length;
              sample();
              yield chunk;
            }
          })();
        };
      }
      if (prop === "write") {
        return (path: string, content: AsyncIterable<Uint8Array> | Iterable<Uint8Array>) => {
          c.writes++;
          return (value as (p: string, c: unknown) => Promise<unknown>).call(
            target,
            path,
            (async function* () {
              for await (const chunk of content as AsyncIterable<Uint8Array>) {
                c.writeBytes += chunk.length;
                sample();
                yield chunk;
              }
            })(),
          );
        };
      }
      return typeof value === "function" ? value.bind(target) : value;
    },
  });
}

const gc = () => (globalThis as { gc?: () => void }).gc?.();

type Row = Record<string, string | number>;
const rows: Row[] = [];

async function measure<T>(label: string, work: () => Promise<T>, extra?: (r: T) => Row) {
  gc();
  gc();
  const m0 = process.memoryUsage();
  peak = { heap: m0.heapUsed, all: m0.heapUsed + m0.arrayBuffers, rss: m0.rss };
  const timer = setInterval(sample, 1);
  const c0 = process.cpuUsage();
  const t0 = performance.now();
  const result = await work();
  const wall = performance.now() - t0;
  const cpu = process.cpuUsage(c0);
  clearInterval(timer);
  sample();
  gc();
  gc();
  const m1 = process.memoryUsage();
  const row: Row = {
    step: label,
    wallMs: Math.round(wall),
    cpuMs: Math.round((cpu.user + cpu.system) / 1000),
    heapPeakAboveMiB: +((peak.heap - m0.heapUsed) / MiB).toFixed(1),
    withBuffersPeakAboveMiB: +((peak.all - m0.heapUsed - m0.arrayBuffers) / MiB).toFixed(1),
    buffersLiveAfterMiB: +((m1.arrayBuffers - m0.arrayBuffers) / MiB).toFixed(1),
    rssPeakMiB: +(peak.rss / MiB).toFixed(0),
    ...(extra ? extra(result) : {}),
  };
  rows.push(row);
  console.log(JSON.stringify(row));
  return result;
}

const du = (dir: string) =>
  existsSync(dir) ? Number(execFileSync("du", ["-sb", dir]).toString().split("\t")[0]) : 0;

// ---------------------------------------------------------------------------------------------
// Objects ("Durable Objects" = run stores under ROOT/<size>/<name>)

const dirOf = (size: Size, name: string) => join(ROOT, size, name);

async function openBackend(store: ReturnType<typeof nodeRunStore>["files"], folder: string, create = false) {
  return createGitFilesBackend({
    files: scopedFiles(store, folder),
    create,
    defaultBranch: "main",
    logAllRefUpdates: false,
  } as never);
}

/** The original run: commits rotating incompressible files over a few slots, plus a log. */
async function seed(size: Size) {
  const shape = SIZES[size];
  const dir = dirOf(size, "original");
  rmSync(join(ROOT, size), { recursive: true, force: true });
  await mkdir(dir, { recursive: true });
  const store = nodeRunStore(dir);
  const repo = await vcs.open(store.files, "/runs/orig");
  const commits: string[] = [];
  let n = 0;
  let log = "";
  for (let c = 0; c < shape.commits; c++) {
    const paths: string[] = [];
    for (let f = 0; f < shape.perCommit; f++) {
      const slot = (c * shape.perCommit + f) % shape.slots;
      const path = `instances/root/data/slot-${slot}.bin`;
      await store.files.write(`/runs/orig/${path}`, [randomBytes(++n, FILE_SIZE)]);
      paths.push(path);
    }
    log += `${JSON.stringify({ at: c, event: "step", data: "x".repeat(200) })}\n`;
    await store.files.write("/runs/orig/log.jsonl", [new TextEncoder().encode(log)]);
    paths.push("log.jsonl");
    commits.push(await repo.commit({ paths, message: `step ${c}`, time: Date.UTC(2026, 0, 1) + c * 1000 }));
  }
  const stats = await repo.repack?.();
  await writeFile(join(ROOT, size, "commits.json"), JSON.stringify(commits));
  console.log(
    JSON.stringify({ size, commits: commits.length, repoBytes: du(join(dir, "runs/orig/.git")), repack: stats }),
  );
}

async function commitsOf(size: Size): Promise<string[]> {
  const { readFile } = await import("node:fs/promises");
  return JSON.parse(await readFile(join(ROOT, size, "commits.json"), "utf8"));
}

/** The object ids of a commit's history: what the eager (blob:none + checkout) set holds. */
async function sets(objects: Parameters<typeof listObjects>[0], point: string) {
  const all: Array<{ id: string; type: string; path?: string }> = [];
  for await (const o of listObjects(objects, { wants: [point] })) all.push(o);
  const commit = await (objects as { get(id: string): Promise<unknown> }).get(point);
  void commit;
  // The point's tree: every object below it (root tree's id from the listing of the commit).
  const pointTree: string[] = [];
  const header = all.find((o) => o.type === "tree" && o.path === "");
  if (header) for await (const o of listObjects(objects, { wants: [header.id] })) pointTree.push(o.id);
  const inPoint = new Set(pointTree);
  const eager = all.filter((o) => o.type !== "blob" || inPoint.has(o.id));
  const missing = all.filter((o) => o.type === "blob" && !inPoint.has(o.id));
  return { all, eager, missing };
}

/**
 * A served repository's upload-pack, in process: a pack of the wanted ids from `source`
 * (reused entries as stored), its bytes counted. The fetch between objects: one subrequest.
 */
function serve(source: Awaited<ReturnType<typeof openBackend>>, wire: { bytes: number; requests: number }) {
  return (ids: readonly string[]) => {
    wire.requests++;
    return (async function* () {
      for await (const chunk of writePack(source.objects, ids.map((id) => ({ id })), {
        packs: source.packs,
        deltaSearch: false,
        bigFileThreshold: PROFILE.bigFileThreshold,
      })) {
        wire.bytes += chunk.length;
        sample();
        yield chunk;
      }
    })();
  };
}

/** Builds the lazy alternative: the eager set fetched from the original, main at the point. */
async function buildPartial(size: Size, sourceName = "original", sourceFolder = "/runs/orig") {
  const commits = await commitsOf(size);
  const point = commits[Math.floor(commits.length * POINT) - 1];
  const original = nodeRunStore(dirOf(size, sourceName));
  const src = await openBackend(original.files, sourceFolder);
  const { all, eager, missing } = await sets(src.objects, point);
  const altDir = dirOf(size, "alternative");
  rmSync(altDir, { recursive: true, force: true });
  await mkdir(altDir, { recursive: true });
  const alt = nodeRunStore(altDir);
  const dst = await openBackend(alt.files, "/runs/alt", true);
  const wire = { bytes: 0, requests: 0 };
  await importPack(dst.objects, serve(src, wire)(eager.map((o) => o.id)), { packs: dst.packs } as never);
  await dst.history.refs.set("refs/heads/main", point);
  await writeFile(
    join(ROOT, size, "partial.json"),
    JSON.stringify({ point, missing: missing.map((o) => o.id), all: all.length }),
  );
  return { point, all, eager, missing, wire, altDir };
}

/** The alternative's object store with a promisor fetcher reading from `source`. */
async function openLazyAlternative(size: Size, source: () => Promise<Awaited<ReturnType<typeof openBackend>>>) {
  const alt = nodeRunStore(dirOf(size, "alternative"));
  const dst = await openBackend(alt.files, "/runs/alt");
  const wire = { bytes: 0, requests: 0 };
  const fetcher: PromisorFetcher = {
    hasPromisorRemote: () => true,
    async fetch(ids) {
      const src = await source();
      await importPack(dst.objects, serve(src, wire)(ids), { packs: dst.packs } as never);
      return [];
    },
  };
  dst.objects.promisor?.setFetcher(fetcher);
  return { dst, wire, alt };
}

async function drain(o: unknown): Promise<number> {
  const content = (o as { content?: AsyncIterable<Uint8Array> })?.content;
  if (!content) throw new Error("no object");
  let n = 0;
  for await (const x of content) n += x.length;
  return n;
}

async function readJson(path: string) {
  const { readFile } = await import("node:fs/promises");
  return JSON.parse(await readFile(path, "utf8"));
}

// ---------------------------------------------------------------------------------------------
// Experiments

async function baseline(size: Size) {
  // Today: the original's whole repository as a bundle, streamed into the alternative's store.
  const c = newCounters();
  const original = nodeRunStore(dirOf(size, "original"));
  const target = dirOf(size, "baseline-alt");
  rmSync(target, { recursive: true, force: true });
  await mkdir(target, { recursive: true });
  const alt = nodeRunStore(target);
  let wire = 0;
  await measure(
    "baseline: bundle copy (whole repository)",
    async () => {
      const { bundle, lfs } = await vcs.bundle!(original.files, "/runs/orig");
      const counting = (async function* () {
        for await (const chunk of bundle) {
          wire += chunk.length;
          sample();
          yield chunk;
        }
      })();
      return vcs.unbundle!(counted(alt.files, c), "/runs/alt", counting, lfs);
    },
    () => ({ wireMiB: +(wire / MiB).toFixed(1), requests: 1, storedMiB: +(du(target) / MiB).toFixed(1) }),
  );
}

async function partial(size: Size) {
  const r = await measure("partial: eager set (blob:none + point's tree)", () => buildPartial(size), (r) => ({
    wireMiB: +(r.wire.bytes / MiB).toFixed(1),
    requests: r.wire.requests,
    eagerObjects: r.eager.length,
    missingBlobs: r.missing.length,
    storedMiB: +(du(r.altDir) / MiB).toFixed(1),
  }));
  void r;
}

/** L1: complete in the background, one bounded slice per event, then drop the promisor. */
async function l1(size: Size, slice = Number(process.env.SLICE ?? 16)) {
  await buildPartial(size);
  const { missing } = await readJson(join(ROOT, size, "partial.json"));
  const original = nodeRunStore(dirOf(size, "original"));
  const { dst, wire, alt } = await openLazyAlternative(size, () => openBackend(original.files, "/runs/orig"));
  // The walk of what is missing (each event may do it again: trees and commits are present).
  const { point } = await readJson(join(ROOT, size, "partial.json"));
  const view = dst.objects.withoutLazyFetch ?? dst.objects;
  const todo = await measure("l1: walk for missing blobs (per event, no fetch)", async () => {
    const out: string[] = [];
    for await (const o of listObjects(view, { wants: [point], ignoreMissingLinks: true } as never)) {
      if (o.type === "blob" && !(await view.has(o.id))) out.push(o.id);
    }
    return out;
  }, (r) => ({ missingBlobs: r.length }));
  if (todo.length !== missing.length) console.log(`warn: walk found ${todo.length}, expected ${missing.length}`);
  let i = 0;
  let longestWall = 0;
  let longestCpu = 0;
  let slices = 0;
  const begin = performance.now();
  while (i < todo.length) {
    const ids = todo.slice(i, i + slice);
    const before = wire.bytes;
    const r0 = rows.length;
    await measure(`l1: slice ${slices + 1} (${ids.length} blobs)`, () => dst.objects.promisor!.prefetch(ids), () => ({
      wireMiB: +((wire.bytes - before) / MiB).toFixed(1),
      requests: 1,
    }));
    const row = rows[r0];
    longestWall = Math.max(longestWall, Number(row.wallMs));
    longestCpu = Math.max(longestCpu, Number(row.cpuMs));
    i += slice;
    slices++;
  }
  const total = performance.now() - begin;
  // Complete: the whole branch lists without a lazy fetch; then the promisor goes.
  let complete = true;
  try {
    for await (const _ of listObjects(view, { wants: [point] })) void _;
  } catch (e) {
    complete = false;
    console.log(`incomplete: ${(e as Error).message}`);
  }
  dst.objects.promisor?.setFetcher(undefined);
  const summary = {
    step: `l1 summary (slice ${slice} blobs ~ ${((slice * FILE_SIZE) / MiB).toFixed(0)} MiB)`,
    slices,
    totalWallMs: Math.round(total),
    longestSliceWallMs: Math.round(longestWall),
    longestSliceCpuMs: Math.round(longestCpu),
    wireMiB: +(wire.bytes / MiB).toFixed(1),
    requests: wire.requests,
    complete: String(complete),
    storedMiB: +(du(dirOf(size, "alternative")) / MiB).toFixed(1),
  };
  rows.push(summary);
  console.log(JSON.stringify(summary));
  void alt;
}

/**
 * L2: the original archived (a) as today's bundle (header + pack, no idx), (b) as pack + idx
 * written in the same pass (writePack's onEntry), laid out as a bare repository in the archive
 * store. Lazy reads of the alternative from each.
 */
async function l2(size: Size) {
  await buildPartial(size);
  const original = nodeRunStore(dirOf(size, "original"));
  const archiveDir = dirOf(size, "archive");
  rmSync(archiveDir, { recursive: true, force: true });
  await mkdir(archiveDir, { recursive: true });
  const archive = nodeRunStore(archiveDir);
  // (a) today's archive: the bundle.
  await measure("l2a: archive as bundle (today)", async () => {
    const { bundle } = await vcs.bundle!(original.files, "/runs/orig");
    await archive.files.write("/bundle/orig.bundle", bundle);
  }, () => ({ archiveMiB: +(du(join(archiveDir, "bundle")) / MiB).toFixed(1) }));
  // (b) pack + idx: the same pack, its idx from the entries' offsets and CRCs as written.
  await measure("l2b: archive as pack + idx (one pass)", async () => {
    const { bundle } = await vcs.bundle!(original.files, "/runs/orig");
    const { refs, pack } = await parseBundle(bundle);
    // The bundle's pack is re-made here with onEntry; in a real change writeBundle passes onEntry.
    void pack;
    const src = await openBackend(original.files, "/runs/orig");
    const listed: Array<{ id: string; type?: never; path?: string }> = [];
    for await (const o of listObjects(src.objects, { wants: [...refs.values()] })) listed.push(o as never);
    const entries: Array<{ id: string; offset: number; crc32: number }> = [];
    let tail = new Uint8Array(0);
    const tmp = "/pack/.git/objects/pack/tmp.pack";
    await archive.files.write(
      tmp,
      (async function* () {
        for await (const chunk of writePack(src.objects, listed as never, {
          packs: src.packs,
          deltaSearch: { windowMemory: PROFILE.deltaWindow, deltaCacheSize: PROFILE.deltaCache },
          bigFileThreshold: PROFILE.bigFileThreshold,
          onEntry: (e) => entries.push({ id: e.id, offset: e.offset, crc32: e.crc32 }),
        })) {
          const t = new Uint8Array(Math.min(20, tail.length + chunk.length));
          const joined = new Uint8Array(tail.length + chunk.length);
          joined.set(tail);
          joined.set(chunk, tail.length);
          t.set(joined.subarray(joined.length - t.length));
          tail = t;
          yield chunk;
        }
      })(),
    );
    const name = `pack-${Buffer.from(tail).toString("hex")}`;
    await archive.files.move(tmp, `/pack/.git/objects/pack/${name}.pack`);
    entries.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)); // the writer does not sort
    const idx = await writePackIndexV2(entries, tail);
    await archive.files.write(`/pack/.git/objects/pack/${name}.idx`, [idx]);
    // A bare repository's few files: HEAD, the refs.
    const enc = new TextEncoder();
    await archive.files.write("/pack/.git/HEAD", [enc.encode("ref: refs/heads/main\n")]);
    for (const [ref, id] of refs) {
      if (ref.startsWith("refs/")) await archive.files.write(`/pack/.git/${ref}`, [enc.encode(`${id}\n`)]);
    }
    await archive.files.write("/pack/.git/config", [enc.encode("[core]\n\trepositoryformatversion = 0\n\tbare = true\n")]);
    return { entries: entries.length, idx: idx.length };
  }, (r) => ({ objects: r.entries, idxKiB: +(r.idx / 1024).toFixed(1), archiveMiB: +(du(join(archiveDir, "pack")) / MiB).toFixed(1) }));
  // The original is deleted: only the archive answers from now on.
  const { missing } = await readJson(join(ROOT, size, "partial.json"));
  // (a) a bundle without idx: any lazy read needs the whole pack indexed first (= a reload).
  const scratchDir = dirOf(size, "scratch");
  rmSync(scratchDir, { recursive: true, force: true });
  await mkdir(scratchDir, { recursive: true });
  const ca = newCounters();
  await measure("l2a: lazy read of 1 old blob from the bundle (index the whole pack first)", async () => {
    const scratch = nodeRunStore(scratchDir);
    const b = await openBackend(scratch.files, "/idx", true);
    const { pack } = await parseBundle(counted(archive.files, ca).read("/bundle/orig.bundle"));
    await importPack(b.objects, pack, { packs: b.packs, baseCacheBytes: PROFILE.resolvedBaseCache } as never);
    return drain(await b.objects.get(missing[0]));
  }, () => ({ archiveReads: ca.reads, archiveReadMiB: +(ca.readBytes / MiB).toFixed(1), storedMiB: +(du(scratchDir) / MiB).toFixed(1) }));
  rmSync(scratchDir, { recursive: true, force: true });
  // (b) pack + idx: range reads only.
  for (const n of [...new Set([1, Math.min(16, missing.length), missing.length])]) {
    const cb = newCounters();
    const { dst, wire } = await openLazyAlternative(size, async () => openBackend(counted(archive.files, cb), "/pack"));
    await measure(`l2b: lazy fetch of ${n} old blob(s) from pack + idx (range reads)`, async () => {
      if (n === 1) {
        return drain(await dst.objects.get(missing[0]));
      }
      return dst.objects.promisor!.prefetch(missing.slice(0, n));
    }, () => ({ archiveReads: cb.reads, archiveReadMiB: +(cb.readBytes / MiB).toFixed(2), wireMiB: +(wire.bytes / MiB).toFixed(2) }));
    // reset the alternative for the next n
    if (n !== missing.length) await buildPartialFromArchive(size);
  }
}

async function buildPartialFromArchive(size: Size) {
  // rebuilds the alternative's eager set from the original (still on disk in this prototype)
  await buildPartial(size);
}

/** L3: archiving an incomplete alternative: complete it first; and the original gone. */
async function l3(size: Size) {
  await buildPartial(size);
  const original = nodeRunStore(dirOf(size, "original"));
  const archiveDir = dirOf(size, "archive-alt");
  rmSync(archiveDir, { recursive: true, force: true });
  await mkdir(archiveDir, { recursive: true });
  const archive = nodeRunStore(archiveDir);
  // (1) The original gone, no archive: the alternative's bundle fails where it lacks an object.
  {
    const { dst } = await openLazyAlternative(size, async () => {
      throw new Error("the original's object is gone (deleted, no archive)");
    });
    void dst;
    const alt = nodeRunStore(dirOf(size, "alternative"));
    let error = "";
    let written = 0;
    await measure("l3: archive incomplete alternative, original gone", async () => {
      try {
        const { bundle } = await vcs.bundle!(alt.files, "/runs/alt");
        await archive.files.write(
          "/alt.bundle",
          (async function* () {
            for await (const c of bundle) {
              written += c.length;
              yield c;
            }
          })(),
        );
      } catch (e) {
        error = (e as Error).message.slice(0, 160);
      }
    }, () => ({ error, bundleBytesWrittenBeforeFailure: written, leftover: String(existsSync(join(archiveDir, "alt.bundle"))) }));
  }
  // (2) Complete first (one pass, the original live), then archive: the cost of the rule.
  {
    const { dst, wire } = await openLazyAlternative(size, () => openBackend(original.files, "/runs/orig"));
    const { missing } = await readJson(join(ROOT, size, "partial.json"));
    await measure("l3: complete before archive (one prefetch of every missing blob)", () =>
      dst.objects.promisor!.prefetch(missing), () => ({ wireMiB: +(wire.bytes / MiB).toFixed(1), requests: wire.requests }));
    const alt = nodeRunStore(dirOf(size, "alternative"));
    await measure("l3: then archive the alternative (bundle)", async () => {
      const { bundle } = await vcs.bundle!(alt.files, "/runs/alt");
      await archive.files.write("/alt.bundle", bundle);
    }, () => ({ archiveMiB: +(du(archiveDir) / MiB).toFixed(1) }));
  }
}

const [cmd, sizeArg] = process.argv.slice(2);
const size = (sizeArg ?? "S") as Size;
const steps: Record<string, (s: Size) => Promise<void>> = { seed, baseline, partial, l1, l2, l3 };
await steps[cmd](size);
await writeFile(join(ROOT, `${size}-${cmd}.rows.json`), JSON.stringify(rows, null, 1));
