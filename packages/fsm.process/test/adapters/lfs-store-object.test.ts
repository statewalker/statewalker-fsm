// A large file's LFS object is stored without a retry (statewalker-fsm#413): its source is hashed,
// and an object the store holds already costs that one read and no write; a new one is written
// to a temporary file of the LFS store, hashed again on the way, and moved to the object of that
// hash. A file rewritten while a commit reads it is committed as the store read it.
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import { webrunVcs } from "../../src/adapters/vcs/index.ts";
import type { RunFiles } from "../../src/core/index.ts";

const MiB = 1024 * 1024;
const SIZE = 2 * MiB + 3;
const BIG = "/runs/r1/instances/root/data/big.bin";

const bytes = (fill: number, size = SIZE) => new Uint8Array(size).fill(fill);

async function sha256(data: Uint8Array): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", data as BufferSource);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function collect(
  content: AsyncIterable<Uint8Array> | Iterable<Uint8Array>,
): Promise<Uint8Array> {
  const parts: Uint8Array[] = [];
  let n = 0;
  for await (const p of content) {
    parts.push(p);
    n += p.length;
  }
  const out = new Uint8Array(n);
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}

/** The files, counting the reads of `path` and calling `afterRead` when one has ended. */
function watched(files: MemFilesApi, path: string, afterRead?: () => Promise<void>) {
  let reads = 0;
  const api = new Proxy(files, {
    get(target, key) {
      const value = Reflect.get(target, key) as unknown;
      if (key !== "read") return typeof value === "function" ? value.bind(target) : value;
      return (p: string, options?: { start?: number; length?: number }) => {
        const inner = target.read(p, options);
        if (p !== path) return inner;
        reads++;
        return (async function* () {
          yield* inner;
          await afterRead?.();
        })();
      };
    },
  });
  return { files: api as unknown as RunFiles, reads: () => reads };
}

describe("an LFS object stored without a retry", () => {
  it("storeObject stores new content under its hash, and finds it again with one read", async () => {
    const files = new MemFilesApi();
    const repo = await webrunVcs({ reflog: false }).open(files as never, "/runs/r1");
    const content = bytes(7);
    const ref = await repo.storeObject(() => [content]);
    expect(ref).toEqual({ ref: await sha256(content), size: SIZE });
    const opened = await repo.openObject(ref);
    expect(opened?.size).toBe(SIZE);
    expect(await sha256(await collect(opened?.content ?? []))).toBe(ref.ref);
    // The object is there: one read, nothing written, no temporary left behind.
    let calls = 0;
    let written = 0;
    const write = files.write.bind(files);
    files.write = async (path, data) => {
      written++;
      return write(path, data);
    };
    expect(
      await repo.storeObject(() => {
        calls++;
        return [content];
      }),
    ).toEqual(ref);
    expect(calls).toBe(1);
    expect(written).toBe(0);
    const left: string[] = [];
    for await (const e of files.list("/runs/r1/.git/lfs", { recursive: true })) {
      if (e.kind === "file") left.push(e.path);
    }
    expect(left).toEqual([
      `/runs/r1/.git/lfs/objects/${ref.ref.slice(0, 2)}/${ref.ref.slice(2, 4)}/${ref.ref}`,
    ]);
  });

  it("commits a file rewritten during the commit as the store read it, with no retry", async () => {
    const mem = new MemFilesApi();
    await mem.write(BIG, [bytes(1)]);
    const second = bytes(2);
    let rewritten = false;
    const { files, reads } = watched(mem, BIG, async () => {
      if (rewritten) return;
      rewritten = true;
      await mem.write(BIG, [second]);
    });
    const repo = await webrunVcs({ reflog: false }).open(files, "/runs/r1");
    const commit = await repo.commit({
      paths: ["instances/root/data/big.bin"],
      message: "000000000001 big",
      time: 0,
    });
    // hashed, then stored: two reads, where the old loop read four times (hash, put, hash, put)
    expect(reads()).toBe(2);
    const opened = await repo.open(commit, "instances/root/data/big.bin");
    expect(opened?.size).toBe(SIZE);
    expect(opened?.sha256).toBe(await sha256(second));
    expect(await sha256(await collect(opened?.content ?? []))).toBe(await sha256(second));
  });
});
