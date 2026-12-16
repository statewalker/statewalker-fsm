// A run's files stream through the store in extents (statewalker-fsm#227): while a handler's file
// is written, logged, committed and read back, the engine holds at most a few extents of it in
// the buffers that cross the store, never a whole file, and an LFS object already stored is not
// written again.
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import { readBundle, writeBundle } from "../../src/adapters/vcs/bundle.ts";
import { webrunVcs } from "../../src/adapters/vcs/index.ts";
import { FILE_EXTENT, type RunStore, runFolder } from "../../src/core/index.ts";
import { createHistory, type History } from "../../src/history/index.ts";
import { heldBytes } from "../held-bytes.ts";
import { engineFor, library, user } from "../helpers.ts";

const MiB = 1024 * 1024;
/** Above the LFS threshold (1 MiB): the commit puts these files in LFS objects. */
const SIZE = 1.25 * MiB + 6;
/** The most bytes of a file the engine may hold at once in the buffers that cross the store. */
const BOUND = 4 * FILE_EXTENT;

/** A store with `append`, as every host's store has (Node, OPFS, SQL). */
function appendingStore(): RunStore {
  const files = new MemFilesApi();
  return {
    files,
    async append(path, bytes) {
      const parts: Uint8Array[] = [];
      if (await files.exists(path)) for await (const part of files.read(path)) parts.push(part);
      await files.write(path, [...parts, bytes]);
    },
  };
}

/**
 * Files writes a.txt and b.txt (the same text), c.txt (another) and the shared s.txt, then
 * done.txt.
 */
function bigFiles() {
  return library(
    [{ key: "Files", events: { done: "Done." }, outputs: { files: [{ path: "done.txt" }] } }],
    [
      ["", "*", "Files"],
      ["Files", "done", ""],
    ],
    {
      "handlers/main/files.ts": [
        `export async function Files(ctx: any) {`,
        `  const same = "é".repeat(${SIZE} >> 1) + "x";`,
        `  await ctx.files.write("a.txt", same);`,
        `  await ctx.files.write("b.txt", same);`,
        `  await ctx.files.write("c.txt", "y".repeat(${SIZE}));`,
        `  await ctx.shared.write("s.txt", "z".repeat(${SIZE}));`,
        `  await ctx.files.write("done.txt", "3");`,
        `}`,
        ``,
      ].join("\n"),
      "triggers/files.ts": [
        `export const Files = { watch: ["file:/done.txt"], observe: (d: any) =>`,
        `  d.get("file:/done.txt") !== undefined ? "done" : undefined };`,
        ``,
      ].join("\n"),
    },
  );
}

async function run() {
  const held = heldBytes(appendingStore(), BOUND);
  let history: History | undefined;
  const env = await engineFor(bigFiles(), {
    runStore: held.store,
    extensions: (store) => {
      history = createHistory(store, { vcs: webrunVcs() });
      return [history.extension];
    },
  });
  const started = await env.engine.start({ process: env.hash, actor: user, runId: "r1" });
  await started.finished;
  return { held, history: history as History };
}

async function length(content: AsyncIterable<Uint8Array>) {
  let n = 0;
  for await (const part of content) n += part.length;
  return n;
}

describe("a run's files in extents", () => {
  it("are written, logged and committed holding a few extents, not a file", async () => {
    const { held } = await run();
    expect(held.peak, held.peakAt).toBeLessThanOrEqual(BOUND);
    // a.txt and b.txt have one LFS object: it is written once.
    const objects = [...held.written].filter(([path]) => path.includes("/.git/lfs/"));
    const sizes = objects.map(([, bytes]) => bytes);
    const sameBytes = 2 * (SIZE >> 1) + 1;
    expect(sizes.filter((n) => n === sameBytes)).toHaveLength(1);
    // c.txt and s.txt: one object each.
    expect(sizes.filter((n) => n === SIZE)).toHaveLength(2);
  });

  it("are read back, from the log and the commit, holding a few extents", async () => {
    const { held, history } = await run();
    held.reset();
    const writes: Array<{ path: string; size: number }> = [];
    for await (const e of history.entries("r1", "root")) {
      // Its text, from the entry or, for a large file, from the run's object.
      if (e.type === "write") {
        writes.push({ path: e.path, size: (await history.writeContent("r1", e))?.length ?? 0 });
      }
    }
    expect(writes).toEqual([
      { path: "a.txt", size: (SIZE >> 1) + 1 },
      { path: "b.txt", size: (SIZE >> 1) + 1 },
      { path: "c.txt", size: SIZE },
      { path: "s.txt", size: SIZE },
      { path: "done.txt", size: 1 },
    ]);
    const opened = await history.openFile("r1", "run:root/data/c.txt", { actor: user });
    expect(await length(opened.content)).toBe(SIZE);
    expect(held.peak, held.peakAt).toBeLessThanOrEqual(BOUND);
  });
});

describe("a restart from here of a run holding large files", () => {
  it("copies the files into the alternative holding a few extents, not a file", async () => {
    const { held, history } = await run();
    const writes: string[] = [];
    for await (const e of history.entries("r1", "root"))
      if (e.type === "write") writes.push(e.stamp);
    // the point: done.txt's write, when the large files are written and the run still runs
    const at = writes[writes.length - 1] as string;
    held.reset();
    await history.alternative({ run: "r1", at, alt: "r2", owner: user });
    expect(held.peak, held.peakAt).toBeLessThanOrEqual(BOUND);
    const sizes: Record<string, number> = {};
    for (const path of ["a.txt", "b.txt", "c.txt"]) {
      const opened = await history.openFile("r2", `run:root/data/${path}`, { actor: user });
      sizes[path] = await length(opened.content);
    }
    // "é" is two bytes in UTF-8
    const same = 2 * (SIZE >> 1) + 1;
    expect(sizes).toEqual({ "a.txt": same, "b.txt": same, "c.txt": SIZE });
  });
});

describe("a run holding large files copied to another object", () => {
  it("is bundled and loaded, its files checked out, holding a few extents, not a file", async () => {
    const { held } = await run();
    const files = held.store.files;
    held.reset();
    const copy = await writeBundle(files, runFolder("r1"));
    const head = await readBundle(files, "/copy/r1", copy.bundle, copy.lfs);
    expect(head).toMatch(/^[0-9a-f]{40}$/);
    expect(held.peak, held.peakAt).toBeLessThanOrEqual(BOUND);
    // the working files, checked out from their LFS objects
    expect(await length(files.read("/copy/r1/instances/root/data/c.txt"))).toBe(SIZE);
  });
});
