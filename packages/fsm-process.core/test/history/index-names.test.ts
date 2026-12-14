// The run index's time-sortable names (statewalker-fsm#231, the human's decision): an entry is
// `<startedAt>-<run>.json`, so one list gives the runs in start order and the newest page costs one
// list plus a read per entry. Lookups by run id go through a map per store; legacy `<run>.json`
// names are renamed by the list that finds them.
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { afterEach, describe, expect, it } from "vitest";
import {
  parseIndexName,
  RUN_INDEX,
  type RunFiles,
  runIndexFile,
  runIndexName,
} from "../../src/core/index.ts";
import type { RunIndexEntry } from "../../src/history/index.ts";
import {
  hasIndexEntry,
  listIndexFiles,
  newestIndexEntries,
  readIndexEntry,
  removeIndexEntry,
  writeIndexEntry,
} from "../../src/history/run-files.ts";
import { nodeRunStore } from "../../src/node/index.ts";

const entry = (run: string, startedAt: number, status = "running"): RunIndexEntry =>
  ({
    run,
    process: "P",
    hash: "h",
    pinned: ["h"],
    owner: { kind: "person", id: "a" },
    status,
    startedAt,
    stamp: "s",
    commit: "c",
  }) as RunIndexEntry;

/** A MemFilesApi counting lists and reads of the index. */
function counted() {
  const files = new MemFilesApi();
  const counts = { lists: 0, reads: 0 };
  const list = files.list.bind(files);
  const read = files.read.bind(files);
  files.list = ((p: string, o?: object) => {
    if (p === RUN_INDEX) counts.lists++;
    return list(p, o as never);
  }) as typeof files.list;
  files.read = ((p: string, o?: object) => {
    if (p.startsWith(`${RUN_INDEX}/`)) counts.reads++;
    return read(p, o as never);
  }) as typeof files.read;
  return { files: files as unknown as RunFiles, counts };
}

async function names(files: RunFiles) {
  const out: string[] = [];
  for await (const f of files.list(RUN_INDEX)) out.push(f.name);
  return out.sort();
}

/** An entry written as names were before (`<run>.json`). */
async function legacy(files: RunFiles, e: RunIndexEntry) {
  await files.write(runIndexFile(`${e.run}.json`), [
    new TextEncoder().encode(`${JSON.stringify(e, null, 2)}\n`),
  ]);
}

describe("an index entry's name", () => {
  it("leads with the start time, zero-padded, so names sort by start time", () => {
    expect(runIndexName("r1", 1_765_700_000_000)).toBe("0001765700000000-r1.json");
    const sorted = [runIndexName("b", 20), runIndexName("a", 3), runIndexName("c", 100)].sort();
    expect(sorted.map((n) => parseIndexName(n)?.run)).toEqual(["a", "b", "c"]);
    expect(parseIndexName("0000000000000020-b.json")).toEqual({ run: "b", startedAt: 20 });
    expect(parseIndexName("b.json")).toEqual({ run: "b", legacy: true });
    expect(parseIndexName("notes.txt")).toBeUndefined();
  });
});

describe("the run index by name", () => {
  it("writes an entry under its time-sortable name and reads it back by the run's id", async () => {
    const { files } = counted();
    await writeIndexEntry(files, entry("r1", 5));
    expect(await names(files)).toEqual([runIndexName("r1", 5)]);
    expect((await readIndexEntry(files, "r1"))?.run).toBe("r1");
    await writeIndexEntry(files, entry("r1", 5, "completed"));
    expect(await names(files)).toEqual([runIndexName("r1", 5)]);
    expect((await readIndexEntry(files, "r1"))?.status).toBe("completed");
  });

  it("finds an entry another writer added, listing once per miss window, not per lookup", async () => {
    const { files, counts } = counted();
    await writeIndexEntry(files, entry("r1", 1));
    expect(await readIndexEntry(files, "r1")).toBeDefined();
    const lists = counts.lists;
    for (let i = 0; i < 50; i++) expect(await readIndexEntry(files, "nope")).toBeUndefined();
    expect(counts.lists - lists).toBeLessThanOrEqual(1);
    expect(await readIndexEntry(files, "nope", { relist: "never" })).toBeUndefined();
    // Another host (its own map): the entry is found once a lookup is allowed to list again.
    const other = new Proxy(files, {}) as RunFiles;
    await writeIndexEntry(other, entry("r2", 2));
    expect((await readIndexEntry(files, "r2", { relist: "always" }))?.run).toBe("r2");
    expect(await hasIndexEntry(files, "r2")).toBe(true);
  });

  it("reads a warm lookup with no list", async () => {
    const { files, counts } = counted();
    for (let i = 0; i < 5; i++) await writeIndexEntry(files, entry(`r${i}`, i));
    await readIndexEntry(files, "r0");
    const lists = counts.lists;
    for (let i = 0; i < 5; i++) await readIndexEntry(files, `r${i}`);
    expect(counts.lists).toBe(lists);
  });

  it("removes an entry", async () => {
    const { files } = counted();
    await writeIndexEntry(files, entry("r1", 1));
    expect(await removeIndexEntry(files, "r1")).toBe(true);
    expect(await readIndexEntry(files, "r1", { relist: "always" })).toBeUndefined();
    expect(await names(files)).toEqual([]);
  });

  it("does not take an entry whose content names another run than its file", async () => {
    const { files } = counted();
    // A legacy run id shaped like a new name: its content says which run it is.
    await files.write(runIndexFile("0000000000000007-x.json"), [
      new TextEncoder().encode(JSON.stringify(entry("0000000000000007-x", 9))),
    ]);
    expect(await readIndexEntry(files, "x", { relist: "always" })).toBeUndefined();
  });
});

describe("the newest page of the run index", () => {
  it("costs one list and a read per entry on the page; pages on from `next`", async () => {
    const { files, counts } = counted();
    for (let i = 1; i <= 7; i++) await writeIndexEntry(files, entry(`r${i}`, i * 10));
    counts.lists = 0;
    counts.reads = 0;
    const first = await newestIndexEntries(files, 3);
    expect(first.entries.map((e) => e.run)).toEqual(["r7", "r6", "r5"]);
    expect(first.total).toBe(7);
    expect(counts.lists).toBe(1);
    expect(counts.reads).toBe(3);
    const second = await newestIndexEntries(files, 3, first.next);
    expect(second.entries.map((e) => e.run)).toEqual(["r4", "r3", "r2"]);
    const last = await newestIndexEntries(files, 3, second.next);
    expect(last.entries.map((e) => e.run)).toEqual(["r1"]);
    expect(last.next).toBeUndefined();
  });

  it("reads down to a name, at least a page: rows already shown stay as newer runs come", async () => {
    const { files } = counted();
    for (let i = 1; i <= 7; i++) await writeIndexEntry(files, entry(`r${i}`, i * 10));
    const first = await newestIndexEntries(files, 2);
    const more = await newestIndexEntries(files, 2, first.next);
    await writeIndexEntry(files, entry("r8", 80));
    const shown = await newestIndexEntries(files, { limit: 2, through: more.next });
    expect(shown.entries.map((e) => e.run)).toEqual(["r8", "r7", "r6", "r5", "r4"]);
    expect(shown.next).toBe(more.next);
    expect((await newestIndexEntries(files, { limit: 2, through: "" })).entries).toHaveLength(8);
  });
});

describe("legacy names", () => {
  it("are renamed by the first list that finds them, once, keeping a newer write", async () => {
    const { files } = counted();
    await legacy(files, entry("old1", 10, "completed"));
    await legacy(files, entry("old2", 20));
    await writeIndexEntry(files, entry("new1", 30));
    expect((await listIndexFiles(files)).map((f) => f.run)).toEqual(["old1", "old2", "new1"]);
    expect(await names(files)).toEqual(
      [runIndexName("old1", 10), runIndexName("old2", 20), runIndexName("new1", 30)].sort(),
    );
    expect((await readIndexEntry(files, "old1"))?.status).toBe("completed");
    // A crash between the new name's write and the old one's removal: the newer write is kept.
    await writeIndexEntry(files, entry("old3", 40, "completed"));
    await legacy(files, entry("old3", 40, "running"));
    await listIndexFiles(files);
    expect(await names(files)).toContain(runIndexName("old3", 40));
    expect(await names(files)).not.toContain("old3.json");
    expect((await readIndexEntry(files, "old3"))?.status).toBe("completed");
  });

  it("are renamed once when two hosts list at once", async () => {
    const base = new MemFilesApi() as unknown as RunFiles;
    for (let i = 0; i < 20; i++) await legacy(base, entry(`l${i}`, i));
    const [a, b] = [new Proxy(base, {}) as RunFiles, new Proxy(base, {}) as RunFiles];
    const [la, lb] = await Promise.all([listIndexFiles(a), listIndexFiles(b)]);
    expect(la).toHaveLength(20);
    expect(lb).toHaveLength(20);
    expect(await names(base)).toEqual(
      Array.from({ length: 20 }, (_, i) => runIndexName(`l${i}`, i)).sort(),
    );
  });
});

describe("a Node run store's names-only list", () => {
  let dir: string | undefined;
  afterEach(async () => {
    if (dir) await rm(dir, { recursive: true, force: true });
  });

  it("lists names and kinds without a stat per file", async () => {
    dir = await mkdtemp(join(tmpdir(), "fsm-index-names-"));
    const store = nodeRunStore(dir);
    for (let i = 0; i < 3; i++) await writeIndexEntry(store.files, entry(`r${i}`, i));
    const listed: Array<{ name: string; kind: string; size?: number }> = [];
    for await (const f of store.files.list(RUN_INDEX, { stats: false })) listed.push(f);
    expect(listed.map((f) => f.name)).toEqual([0, 1, 2].map((i) => runIndexName(`r${i}`, i)));
    expect(listed.every((f) => f.kind === "file" && f.size === undefined)).toBe(true);
  });
});
