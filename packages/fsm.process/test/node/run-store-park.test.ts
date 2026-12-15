// The Node run store replaces a small file without renaming over it (statewalker-fsm#206): on
// ext4 a rename over an existing file forces a writeback, most of a long run's time. It parks the
// file under a hidden name, renames the new one in, and removes the parked one; while a file is
// parked and missing (a crash, or another host reading meanwhile), the store reads the parked
// one. A crash anywhere leaves the old content or the new, as a rename over the file did.
import fs, { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { syncBuiltinESMExports } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Worker } from "node:worker_threads";
import type { FilesApi } from "@statewalker/webrun-files";
import { afterEach, describe, expect, it } from "vitest";
import { nodeRunStore } from "../../src/node/index.ts";
import { parkedName } from "../../src/node/replace.ts";

const roots: string[] = [];
const tempDir = async () => {
  const dir = await mkdtemp(join(tmpdir(), "fsm-park-"));
  roots.push(dir);
  return dir;
};
afterEach(async () => {
  for (const dir of roots.splice(0)) await rm(dir, { recursive: true, force: true, maxRetries: 5 });
});

const bytes = (text: string) => [new TextEncoder().encode(text)];
async function text(store: ReturnType<typeof nodeRunStore>, path: string) {
  const chunks: Uint8Array[] = [];
  for await (const chunk of store.files.read(path)) chunks.push(chunk);
  return Buffer.concat(chunks).toString();
}
async function names(store: ReturnType<typeof nodeRunStore>, path: string) {
  const out: string[] = [];
  for await (const info of store.files.list(path)) out.push(info.name);
  return out.sort();
}

/** The store's files as the FilesApi they are (the history's VCS moves and states files). */
const api = (store: ReturnType<typeof nodeRunStore>) => store.files as unknown as FilesApi;

/** A run folder left by a crash after the file was parked, before the new one was renamed in. */
async function crashedAfterPark(old: string) {
  const dir = await tempDir();
  writeFileSync(join(dir, parkedName("f.txt")), old);
  return { dir, store: nodeRunStore(dir) };
}

describe("a small file replaced by the Node run store (statewalker-fsm#206)", () => {
  it("never renames over an existing file, and leaves only the new file", async () => {
    const dir = await tempDir();
    const store = nodeRunStore(dir);
    await store.files.write("a/f.txt", bytes("one"));
    const overs: string[] = [];
    const rename = fs.renameSync;
    fs.renameSync = (from, to) => {
      if (existsSync(to)) overs.push(String(to));
      rename(from, to);
    };
    syncBuiltinESMExports();
    try {
      await store.files.write("a/f.txt", bytes("two"));
      await store.files.write("a/f.txt", bytes("three"));
    } finally {
      fs.renameSync = rename;
      syncBuiltinESMExports();
    }
    expect(overs).toEqual([]);
    expect(await text(store, "a/f.txt")).toBe("three");
    expect(readdirSync(join(dir, "a"))).toEqual(["f.txt"]);
  });

  it("reads a parked file whose replace crashed as the file: its old content", async () => {
    const { store } = await crashedAfterPark("old");
    expect(await text(store, "f.txt")).toBe("old");
    expect(await store.files.exists("f.txt")).toBe(true);
    expect(await names(store, "/")).toEqual(["f.txt"]);
    expect(await api(store).stats("f.txt")).toMatchObject({ kind: "file", size: 3 });
  });

  it("reads a large parked file whole", async () => {
    const big = "x".repeat(200 * 1024);
    const { store } = await crashedAfterPark(big);
    expect(await text(store, "f.txt")).toBe(big);
  });

  it("ignores a parked file left beside the new one (a crash before its removal)", async () => {
    const dir = await tempDir();
    writeFileSync(join(dir, "f.txt"), "new");
    writeFileSync(join(dir, parkedName("f.txt")), "old");
    const store = nodeRunStore(dir);
    expect(await text(store, "f.txt")).toBe("new");
    expect(await names(store, "/")).toEqual(["f.txt"]);
    await store.files.write("f.txt", bytes("newer"));
    expect(await text(store, "f.txt")).toBe("newer");
    expect(readdirSync(dir)).toEqual(["f.txt"]);
  });

  it("writes over a crashed replace, leaving only the new file", async () => {
    const { dir, store } = await crashedAfterPark("old");
    await store.files.write("f.txt", bytes("new"));
    expect(await text(store, "f.txt")).toBe("new");
    expect(readdirSync(dir)).toEqual(["f.txt"]);
  });

  it("removes a parked file with the file: it does not come back", async () => {
    const { dir, store } = await crashedAfterPark("old");
    expect(await store.files.remove("f.txt")).toBe(true);
    expect(await store.files.exists("f.txt")).toBe(false);
    expect(await text(store, "f.txt")).toBe("");
    expect(readdirSync(dir)).toEqual([]);
  });

  it("moves and copies a parked file as the file", async () => {
    const { dir, store } = await crashedAfterPark("old");
    await api(store).copy("f.txt", "c.txt");
    await api(store).move("f.txt", "m.txt");
    expect(await text(store, "c.txt")).toBe("old");
    expect(await text(store, "m.txt")).toBe("old");
    expect(await store.files.exists("f.txt")).toBe(false);
    expect(readdirSync(dir).sort()).toEqual(["c.txt", "m.txt"]);
  });

  it("refuses to write over a folder, leaving the folder and its files in place", async () => {
    const dir = await tempDir();
    const store = nodeRunStore(dir);
    await store.files.write("d/inner.txt", bytes("kept"));
    await expect(store.files.write("d", bytes("file"))).rejects.toThrow(/EISDIR/);
    expect(await text(store, "d/inner.txt")).toBe("kept");
    expect(readdirSync(dir)).toEqual(["d"]);
    expect(readdirSync(join(dir, "d"))).toEqual(["inner.txt"]);
  });

  for (const [label, size] of [
    ["a small file", 1],
    ["a file over the store's small size", 100 * 1024],
  ] as const) {
    it(`shows another reader ${label}'s old or new content while a writer replaces it, never none`, async () => {
      const dir = await tempDir();
      const store = nodeRunStore(dir);
      const pad = "x".repeat(size);
      await store.files.write("f.txt", bytes(`0${pad}`));
      const writer = new Worker(
        `const { nodeRunStore } = await import(${JSON.stringify(new URL("../../src/node/index.ts", import.meta.url).href)});
         const store = nodeRunStore(${JSON.stringify(dir)});
         const pad = "x".repeat(${size});
         for (let i = 1; i <= 250; i++) await store.files.write("f.txt", [new TextEncoder().encode(i + pad)]);`,
        { eval: true, execArgv: ["--experimental-transform-types", "--no-warnings"] },
      );
      const done = new Promise((resolve, reject) => {
        writer.once("exit", resolve);
        writer.once("error", reject);
      });
      let finished = false;
      void done.then(() => {
        finished = true;
      });
      const seen: string[] = [];
      while (!finished) {
        const value = await text(store, "f.txt");
        if (!/^\d+x*$/.test(value) || !value.endsWith(pad)) seen.push(`${value.length} bytes`);
        if (!(await store.files.exists("f.txt"))) seen.push("missing");
        // The store's calls are synchronous: let the worker's exit through.
        await new Promise((resolve) => setImmediate(resolve));
      }
      await done;
      expect(seen).toEqual([]);
      expect(readFileSync(join(dir, "f.txt"), "utf8")).toBe(`250${pad}`);
    });
  }
});
