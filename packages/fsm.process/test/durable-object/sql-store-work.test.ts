// The SQL run store's work per write on workerd (statewalker-fsm#226): a run of 100,000 history
// entries writes a file and appends a log entry per entry, so the statements and transactions of
// one write are the store's share of an entry's CPU. A write of a file whose folder exists is one
// transaction, and does not look up every ancestor folder; the file ids it allocates stay unique
// across a store opened again on the same storage.
import { DatabaseSync } from "node:sqlite";
import { describe, expect, it } from "vitest";
import { sqlRunStore } from "../../src/durable-object/index.ts";
import { nodeSqlStorage } from "./node-sql-storage.ts";

const text = (s: string) => [new TextEncoder().encode(s)];
const read = async (content: AsyncIterable<Uint8Array>) => {
  let out = "";
  for await (const part of content) out += new TextDecoder().decode(part);
  return out;
};
const DEEP = "/runs/r1/instances/root/files/data";

describe("the SQL run store's work per write", () => {
  it("writes a new file into an existing folder in one transaction and five statements", async () => {
    const storage = nodeSqlStorage();
    const store = sqlRunStore(storage);
    await store.files.write(`${DEEP}/a.json`, text("a"));
    const before = { ...storage.counts };
    await store.files.write(`${DEEP}/b.json`, text("b"));
    expect(storage.counts.transactions - before.transactions).toBe(1);
    // The extent, the old entry, the parent folder, the new entry, the next file id.
    expect(storage.counts.statements - before.statements).toBeLessThanOrEqual(5);
  });

  it("replaces a file in one transaction and five statements", async () => {
    const storage = nodeSqlStorage();
    const store = sqlRunStore(storage);
    await store.files.write(`${DEEP}/a.json`, text("a"));
    const before = { ...storage.counts };
    await store.files.write(`${DEEP}/a.json`, text("a2"));
    expect(storage.counts.transactions - before.transactions).toBe(1);
    // The extent, the old entry, its old content, the entry, the next file id.
    expect(storage.counts.statements - before.statements).toBeLessThanOrEqual(5);
    expect(await read(store.files.read(`${DEEP}/a.json`))).toBe("a2");
  });

  it("still creates every missing folder of a new file", async () => {
    const store = sqlRunStore(nodeSqlStorage());
    await store.files.write(`${DEEP}/a.json`, text("a"));
    for (const dir of ["/runs", "/runs/r1", "/runs/r1/instances", DEEP]) {
      expect(await store.files.stats(dir)).toEqual({ kind: "directory" });
    }
    await expect(store.files.write(`${DEEP}/a.json/x`, text("x"))).rejects.toThrow(/is a file/);
  });

  it("keeps file ids unique across a store opened again on the same storage", async () => {
    const db = new DatabaseSync(":memory:");
    const first = sqlRunStore(nodeSqlStorage({ db }));
    await first.files.write("/a", text("a"));
    await first.append("/log", new TextEncoder().encode("1"));
    await first.files.copy("/a", "/c");
    const again = sqlRunStore(nodeSqlStorage({ db }));
    await again.files.write("/b", text("b"));
    await again.append("/log2", new TextEncoder().encode("2"));
    expect(await read(again.files.read("/a"))).toBe("a");
    expect(await read(again.files.read("/c"))).toBe("a");
    expect(await read(again.files.read("/b"))).toBe("b");
    expect(await read(again.files.read("/log"))).toBe("1");
    expect(await read(again.files.read("/log2"))).toBe("2");
    const fids = db.prepare("SELECT fid FROM fs_entries WHERE fid IS NOT NULL").all();
    expect(new Set(fids.map((r) => r.fid)).size).toBe(fids.length);
  });

  it("keeps the old file when a write fails, and the next write gets a fresh id", async () => {
    const db = new DatabaseSync(":memory:");
    const store = sqlRunStore(nodeSqlStorage({ db }));
    await store.files.write("/a", text("old"));
    const failing = (async function* () {
      yield new TextEncoder().encode("partial");
      throw new Error("the writer died");
    })();
    await expect(store.files.write("/a", failing)).rejects.toThrow(/died/);
    expect(await read(store.files.read("/a"))).toBe("old");
    await store.files.write("/b", text("b"));
    expect(await read(store.files.read("/a"))).toBe("old");
    expect(await read(store.files.read("/b"))).toBe("b");
  });

  it("gives two live stores on one storage different file ids", async () => {
    // A host may load a new object over the same storage while the old one still writes.
    const storage = nodeSqlStorage();
    const x = sqlRunStore(storage);
    const y = sqlRunStore(storage);
    await x.files.write("/a", text("AAA"));
    await y.files.write("/b", text("BBB"));
    await y.append("/log", new TextEncoder().encode("L"));
    await x.files.write("/c", text("CCC"));
    expect(await read(x.files.read("/a"))).toBe("AAA");
    expect(await read(y.files.read("/b"))).toBe("BBB");
    expect(await read(y.files.read("/log"))).toBe("L");
    expect(await read(y.files.read("/c"))).toBe("CCC");
  });
});
