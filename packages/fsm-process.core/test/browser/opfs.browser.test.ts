// The OPFS run store: its port suite in the page (createWritable appends) and in a Worker (sync
// access handles, as the engine runs it), the torn-line repair, and reads racing a rewrite.
import { beforeAll, describe, expect, it } from "vitest";
import { opfsRunStore } from "../../src/adapters/browser/index.ts";
import { runStoreSuite } from "../../src/conformance/index.ts";
import { freshDir, inWorker } from "./opfs-util.ts";

const encode = (text: string) => new TextEncoder().encode(text);
async function readText(store: Awaited<ReturnType<typeof opfsRunStore>>, path: string) {
  const parts: Uint8Array[] = [];
  for await (const bytes of store.files.read(path)) parts.push(bytes);
  return new TextDecoder().decode(await new Blob(parts as BlobPart[]).arrayBuffer());
}

describe("run store port: opfsRunStore in the page", () => {
  for (const test of runStoreSuite.tests) {
    it(test.name, async () => {
      const store = await opfsRunStore({ root: await freshDir(`page/${test.name}`) });
      try {
        await test.run({ runStore: store });
      } finally {
        await store.close();
      }
    });
  }
});

describe("run store port: opfsRunStore in a Worker", () => {
  let results: Map<string, string | undefined>;
  beforeAll(async () => {
    results = await inWorker("run store", "worker");
  });
  for (const test of runStoreSuite.tests) {
    it(test.name, () => {
      expect(results.has(test.name), "the Worker ran it").toBe(true);
      expect(results.get(test.name)).toBeUndefined();
    });
  }
});

describe("opfsRunStore in a Worker: the torn-line repair of sync access handle appends", () => {
  let results: Map<string, string | undefined>;
  beforeAll(async () => {
    results = await inWorker("torn lines", "torn-worker");
  });
  for (const name of [
    "a torn last line is cut back",
    "a torn line longer than 64 KiB is cut back",
    "a file holding only a torn line is emptied",
    "a whole last line is kept",
  ]) {
    it(name, () => {
      expect(results.has(name), "the Worker ran it").toBe(true);
      expect(results.get(name)).toBeUndefined();
    });
  }
});

describe("opfsRunStore", () => {
  it("appending to a file whose last line is torn first cuts it back to the last newline", async () => {
    const store = await opfsRunStore({ root: await freshDir("torn") });
    await store.files.write("/log/a.jsonl", [encode('{"a":1}\n{"b":')]);
    await store.append?.("/log/a.jsonl", encode('{"c":3}\n'));
    expect(await readText(store, "/log/a.jsonl")).toBe('{"a":1}\n{"c":3}\n');
    await store.close();
  });

  it("a read racing a rewrite of the file returns one whole version, never a cut one", async () => {
    const store = await opfsRunStore({ root: await freshDir("race") });
    const big = (c: string) => `${c.repeat(64 * 1024)}\n`;
    await store.files.write("/run.json", [encode(big("a"))]);
    const reads = Array.from({ length: 20 }, () => readText(store, "/run.json"));
    const writes = ["b", "c", "d"].map((c) => store.files.write("/run.json", [encode(big(c))]));
    await Promise.all(writes);
    for (const text of await Promise.all(reads)) {
      expect(text.length).toBe(64 * 1024 + 1);
      expect(new Set(text.trimEnd()).size).toBe(1);
    }
    await store.close();
  });
});
