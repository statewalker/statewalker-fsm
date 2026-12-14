// Prototype of statewalker-fsm#243 option c: the compressed run store reads back what was written.
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import { compressedRunStore, isCompressedPath, type RunStore } from "../src/core/index.ts";

const enc = new TextEncoder();
const dec = new TextDecoder();

function memStore(): RunStore & { raw: MemFilesApi } {
  const raw = new MemFilesApi();
  return {
    raw,
    files: raw,
    async append(path, bytes) {
      const old = (await raw.exists(path)) ? await readAll(raw, path) : new Uint8Array(0);
      const next = new Uint8Array(old.length + bytes.length);
      next.set(old);
      next.set(bytes, old.length);
      await raw.write(path, [next]);
    },
  };
}

async function readAll(files: RunStore["files"], path: string, options?: { start?: number; length?: number }) {
  const parts: Uint8Array[] = [];
  for await (const p of files.read(path, options)) parts.push(p);
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

const chunk = "/runs/r1/instances/root.1.1/log/0001.jsonl";
const snapshot = "/runs/r1/instances/root.1.1/snapshot.json";

describe("compressed run store", () => {
  it("compresses only the engine formats of run folders", () => {
    expect(isCompressedPath(snapshot)).toBe(true);
    expect(isCompressedPath(chunk)).toBe(true);
    expect(isCompressedPath("/runs/r1/run.json")).toBe(true);
    expect(isCompressedPath("/runs/r1/instances/root/jobs/k.json")).toBe(true);
    expect(isCompressedPath("/runs/r1/.git/HEAD")).toBe(false);
    expect(isCompressedPath("/runs/r1/instances/root/data/x.json")).toBe(false);
    expect(isCompressedPath("/runs/r1.bundle")).toBe(false);
    expect(isCompressedPath("/index/runs/r1.json")).toBe(false);
  });

  it("reads back a file written whole, smaller on disk, with ranges", async () => {
    const base = memStore();
    const store = compressedRunStore(base);
    const text = JSON.stringify({ instance: "root.1.1.1.1.1.1.1.1", parent: { instance: "root.1.1.1.1.1.1.1" } });
    await store.files.write(snapshot, [enc.encode(text)]);
    expect(dec.decode(await readAll(store.files, snapshot))).toBe(text);
    expect(dec.decode(await readAll(store.files, snapshot, { start: 2, length: 8 }))).toBe(text.slice(2, 10));
    const stored = await readAll(base.raw, snapshot);
    expect(stored[0]).toBe(0xf5);
  });

  it("reads back appended records, after a reopen too, and skips a torn last frame", async () => {
    const base = memStore();
    const lines = Array.from({ length: 50 }, (_, i) => `${JSON.stringify({ instance: "root.1.1.1.1.1", n: i })}\n`);
    let store = compressedRunStore(base);
    for (const l of lines.slice(0, 20)) await store.append?.(chunk, enc.encode(l));
    store = compressedRunStore(base); // a new host: no dictionary in memory
    for (const l of lines.slice(20)) await store.append?.(chunk, enc.encode(l));
    expect(dec.decode(await readAll(store.files, chunk))).toBe(lines.join(""));
    const stored = await readAll(base.raw, chunk);
    expect(stored.length).toBeLessThan(lines.join("").length / 2);
    await base.raw.write(chunk, [stored.subarray(0, stored.length - 3)]);
    expect(dec.decode(await readAll(store.files, chunk))).toBe(lines.slice(0, 49).join(""));
  });

  it("keeps plain files written before it plain, and reads them", async () => {
    const base = memStore();
    await base.raw.write(chunk, [enc.encode("a\n")]);
    const store = compressedRunStore(base);
    await store.append?.(chunk, enc.encode("b\n"));
    expect(dec.decode(await readAll(base.raw, chunk))).toBe("a\nb\n");
    expect(dec.decode(await readAll(store.files, chunk))).toBe("a\nb\n");
  });

  it("turns a chunk written whole into frames when appended to", async () => {
    const store = compressedRunStore(memStore());
    await store.files.write(chunk, [enc.encode("a\n")]);
    await store.append?.(chunk, enc.encode("b\n"));
    await store.append?.(chunk, enc.encode("c\n"));
    expect(dec.decode(await readAll(store.files, chunk))).toBe("a\nb\nc\n");
  });
});
