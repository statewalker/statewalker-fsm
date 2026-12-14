// The run index kept in memory (statewalker-fsm#231): read whole on the first ask, then only the
// entries this history rewrote, or, revalidating, those another writer changed.
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import { webrunVcs } from "../../src/adapters/vcs/index.ts";
import { filesRunStore, runIndexPath } from "../../src/core/index.ts";
import { createHistory, type RunIndexEntry } from "../../src/history/index.ts";
import { writeIndexEntry } from "../../src/history/run-files.ts";
import { runIndexCache } from "../../src/history/run-index-cache.ts";
import { engineFor, loopLibrary, user } from "../helpers.ts";

const entry = (run: string, status: RunIndexEntry["status"] = "running"): RunIndexEntry => ({
  run,
  process: "P",
  hash: "h",
  pinned: ["h"],
  owner: { kind: "person", id: "a" },
  status,
  startedAt: 1,
  stamp: "s",
  commit: "c",
});

/** A MemFilesApi counting the reads of run index entries. */
function counting() {
  const files = new MemFilesApi();
  const counts = { index: 0 };
  const read = files.read.bind(files);
  files.read = ((p: string, o?: { start?: number; length?: number }) => {
    if (p.startsWith("/index/runs/")) counts.index++;
    return read(p, o);
  }) as typeof files.read;
  return { files, counts };
}

describe("the run index cache", () => {
  it("reads every entry once, then only those this history rewrote or removed", async () => {
    const { files, counts } = counting();
    const cache = runIndexCache(files, { revalidate: false });
    await writeIndexEntry(cache.files, entry("a"));
    await writeIndexEntry(cache.files, entry("b"));
    expect((await cache.entries()).map((e) => e.run)).toEqual(["a", "b"]);
    counts.index = 0;
    expect(await cache.entries()).toHaveLength(2);
    expect(counts.index).toBe(0);
    await writeIndexEntry(cache.files, entry("b", "completed"));
    await writeIndexEntry(cache.files, entry("c"));
    expect((await cache.entries()).map((e) => `${e.run}:${e.status}`)).toEqual([
      "a:running",
      "b:completed",
      "c:running",
    ]);
    expect(counts.index).toBe(2);
    await cache.files.remove(runIndexPath("a", 1));
    expect((await cache.entries()).map((e) => e.run)).toEqual(["b", "c"]);
  });

  it("revalidating, finds the entries another writer added, changed or removed", async () => {
    const { files, counts } = counting();
    const cache = runIndexCache(files);
    await writeIndexEntry(files, entry("a"));
    expect(await cache.entries()).toHaveLength(1);
    // Another host: its writes do not go through the cache's files.
    await writeIndexEntry(files, entry("b"));
    await new Promise((r) => setTimeout(r, 2));
    await writeIndexEntry(files, entry("a", "completed"));
    counts.index = 0;
    expect((await cache.entries()).map((e) => `${e.run}:${e.status}`)).toEqual([
      "a:completed",
      "b:running",
    ]);
    expect(counts.index).toBe(2);
    counts.index = 0;
    expect(await cache.entries()).toHaveLength(2);
    expect(counts.index).toBe(0);
    await files.remove(runIndexPath("b", 1));
    expect((await cache.entries()).map((e) => e.run)).toEqual(["a"]);
  });

  it("reads everything again once the index folder is removed", async () => {
    const { files } = counting();
    const cache = runIndexCache(files, { revalidate: false });
    await writeIndexEntry(cache.files, entry("a"));
    expect(await cache.entries()).toHaveLength(1);
    await cache.files.remove("/index");
    expect(await cache.entries()).toHaveLength(0);
  });

  it("hands out copies: what a caller changes stays out of it", async () => {
    const { files } = counting();
    const cache = runIndexCache(files, { revalidate: false });
    await writeIndexEntry(cache.files, entry("a"));
    (await cache.entries())[0].status = "failed";
    expect((await cache.entries())[0].status).toBe("running");
  });
});

describe("the history's runs", () => {
  it("are read from the store once, then follow the runs this history writes", async () => {
    const { files, counts } = counting();
    const store = filesRunStore(files);
    const history = createHistory(store, { vcs: webrunVcs({ reflog: false }) });
    const { engine, hash } = await engineFor(loopLibrary(), {
      runStore: store,
      extensions: () => [history.extension],
    });
    for (const runId of ["r1", "r2"]) {
      const run = await engine.start({ process: hash, actor: user, runId });
      await run.finished;
      await history.settled(runId);
    }
    expect((await history.runs()).map((e) => `${e.run}:${e.status}`)).toEqual([
      "r1:completed",
      "r2:completed",
    ]);
    counts.index = 0;
    expect(await history.runs({ status: "completed" })).toHaveLength(2);
    expect(counts.index).toBe(0);
    const r3 = await engine.start({ process: hash, actor: user, runId: "r3" });
    await r3.finished;
    await history.settled("r3");
    expect((await history.runs()).map((e) => `${e.run}:${e.status}`)).toEqual([
      "r1:completed",
      "r2:completed",
      "r3:completed",
    ]);
  });
});
