// The OPFS run store: its port suite in the page (createWritable appends) and in a Worker (sync
// access handles, as the engine runs it), the torn-line repair, and reads racing a rewrite.
import { BrowserFilesApi } from "@statewalker/webrun-files-browser";
import { beforeAll, describe, expect, it } from "vitest";
import { opfsRunStore } from "../../src/adapters/browser/index.ts";
import { runStoreSuite } from "../../src/conformance/index.ts";
import { freshDir } from "./opfs-util.ts";
import { inWorker } from "./test-worker.ts";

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

/**
 * The most OPFS round trips each store call of a step may cost, in a Worker (round-trip-tests.ts):
 * the count of the store as it is, so a change that adds a round trip fails here on any machine,
 * where the scale scenario's time only grows (statewalker-fsm#484). A sync access handle's calls
 * count: in Chromium each is a round trip too. Before #484: read 4, new file 6 (no sync access
 * handle), loose object 13.
 */
const ROUND_TRIP_BUDGETS: Record<string, number> = {
  // exists, stats: a `getFile` each; the read reads the `File` stats took.
  "read a known file (exists, stats, read)": 3,
  // A writable stream's swap file: open, write, close (crash-safe, kept).
  "rewrite a known file": 3,
  // A hidden sibling written through a sync access handle (open, write, flush, close), moved in.
  "write a new file in a known folder": 7,
  // stats (a folder lookup), then createExclusive's Web Lock, temporary file and check, then the
  // known file's native move.
  "store a loose object (stats, createExclusive, move)": 11,
  // A sync access handle kept open: write, flush.
  "append to an open log": 2,
  "list a known folder of 10 files": 11,
};

describe("opfsRunStore in a Worker: OPFS round trips a step's store calls cost", () => {
  const details = new Map<string, unknown>();
  let results: Map<string, string | undefined>;
  beforeAll(async () => {
    results = await inWorker("round trips", "round-trips", { details });
  });
  for (const [name, budget] of Object.entries(ROUND_TRIP_BUDGETS)) {
    it(name, () => {
      expect(results.get(name)).toBeUndefined();
      const { counts, perStep } = details.get(name) as { counts: object; perStep: number };
      expect(perStep, `round trips a step: ${JSON.stringify(counts)}`).toBeLessThanOrEqual(budget);
    });
  }
});

describe("opfsRunStore in a Worker: reads after sync access handle appends", () => {
  let results: Map<string, string | undefined>;
  beforeAll(async () => {
    results = await inWorker("reads after appends", "appends-worker");
  });
  it("a read after exists or stats reads the appends made since", () => {
    expect(results.has("a read after exists or stats reads the appends made since")).toBe(true);
    expect(
      results.get("a read after exists or stats reads the appends made since"),
    ).toBeUndefined();
  });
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

/** Two stores over one root: what one removes or recreates, the other's cached handles must see. */
describe("opfsRunStore with another store over its root", () => {
  /** The whole FilesApi, as the run repositories' git layer sees it. */
  type Files = Awaited<ReturnType<typeof opfsRunStore>>["files"] & {
    stats(path: string): Promise<{ kind: string } | undefined>;
    createExclusive(
      path: string,
      content: Iterable<Uint8Array> | AsyncIterable<Uint8Array>,
    ): Promise<boolean>;
  };
  async function twoStores(name: string) {
    const root = await freshDir(`page/two stores/${name}`);
    const a = await opfsRunStore({ root });
    const b = await opfsRunStore({ root });
    return { root, a, b, af: a.files as Files };
  }

  it("exists, stats, read, write, createExclusive and append after the other removed the folder", async () => {
    const { a, b, af } = await twoStores("removed");
    try {
      await a.files.write("/r/x/f.json", [encode("1")]);
      await a.append?.("/r/x/log.jsonl", encode("{}\n"));
      expect(await readText(a, "/r/x/f.json")).toBe("1");
      expect(await a.files.exists("/r/x")).toBe(true);
      expect(await b.files.remove("/r")).toBe(true);

      expect(await a.files.exists("/r/x/f.json")).toBe(false);
      expect(await a.files.exists("/r/x")).toBe(false);
      expect(await af.stats("/r/x/f.json")).toBeUndefined();
      expect(await readText(a, "/r/x/f.json")).toBe("");

      await a.files.write("/r/x/f.json", [encode("2")]);
      expect(await readText(b, "/r/x/f.json")).toBe("2");
      expect(await b.files.remove("/r")).toBe(true);
      expect(await af.createExclusive("/r/x/HEAD.lock", [encode("3")])).toBe(true);
      expect(await readText(b, "/r/x/HEAD.lock")).toBe("3");
      expect(await b.files.remove("/r")).toBe(true);
      await a.append?.("/r/x/log.jsonl", encode("{}\n"));
      expect(await readText(b, "/r/x/log.jsonl")).toBe("{}\n");
    } finally {
      await a.close();
      await b.close();
    }
  });

  it("a cached handle is looked up again after the other removed and recreated the folder", async () => {
    const { a, b, af } = await twoStores("recreated");
    try {
      await a.files.write("/r/x/f.json", [encode("old")]);
      await a.files.write("/r/x/g.json", [encode("old")]);
      expect(await readText(a, "/r/x/f.json")).toBe("old");
      expect(await a.files.exists("/r/x/g.json")).toBe(true);

      expect(await b.files.remove("/r")).toBe(true);
      await b.files.write("/r/x/f.json", [encode("new")]);
      await b.files.write("/r/x/g", [encode("now a file")]);

      expect(await readText(a, "/r/x/f.json")).toBe("new");
      expect(await a.files.exists("/r/x/g.json")).toBe(false);
      expect(await af.stats("/r/x/g.json")).toBeUndefined();
      expect((await af.stats("/r/x/f.json"))?.kind).toBe("file");
      const listed = [];
      for await (const entry of a.files.list("/r/x")) listed.push(entry.name);
      expect(listed.sort()).toEqual(["f.json", "g"]);
      await a.files.write("/r/x/g.json", [encode("again")]);
      expect(await readText(b, "/r/x/g.json")).toBe("again");
    } finally {
      await a.close();
      await b.close();
    }
  });

  it("a read after exists or stats reads what the other store wrote, moved there or removed since (statewalker-fsm#484)", async () => {
    const { a, b, af } = await twoStores("proven");
    try {
      await a.files.write("/p/f.json", [encode("old")]);
      expect(await readText(a, "/p/f.json")).toBe("old");

      expect(await a.files.exists("/p/f.json")).toBe(true);
      await b.files.write("/p/f.json", [encode("new")]);
      expect(await readText(a, "/p/f.json")).toBe("new");

      expect((await af.stats("/p/f.json"))?.kind).toBe("file");
      await b.files.write("/p/g.json", [encode("moved")]);
      expect(await b.files.move?.("/p/g.json", "/p/f.json")).toBe(true);
      expect(await readText(a, "/p/f.json")).toBe("moved");

      expect(await a.files.exists("/p/f.json")).toBe(true);
      expect(await b.files.remove("/p/f.json")).toBe(true);
      expect(await readText(a, "/p/f.json")).toBe("");

      await a.files.write("/p/h.json", [encode("1\n")]);
      expect(await a.files.exists("/p/h.json")).toBe(true);
      await a.append?.("/p/h.json", encode("2\n"));
      expect(await readText(a, "/p/h.json")).toBe("1\n2\n");
    } finally {
      await a.close();
      await b.close();
    }
  });

  it("moves a known file onto a file, never onto a folder, nor one the other removed (statewalker-fsm#484)", async () => {
    const { a, b } = await twoStores("move known");
    try {
      for (const name of ["a", "b", "c"]) {
        await a.files.write(`/m/${name}`, [encode(name)]);
        expect(await readText(a, `/m/${name}`)).toBe(name);
      }
      await a.files.write("/m/d/inside", [encode("in")]);
      expect(await a.files.move?.("/m/a", "/m/d")).toBe(false);
      expect(await readText(a, "/m/a")).toBe("a");
      expect(await readText(a, "/m/d/inside")).toBe("in");

      expect(await a.files.move?.("/m/a", "/m/b")).toBe(true);
      expect(await a.files.exists("/m/a")).toBe(false);
      expect(await readText(b, "/m/b")).toBe("a");
      expect(await a.files.move?.("/m/b", "/m/new/b")).toBe(true);
      expect(await readText(b, "/m/new/b")).toBe("a");

      expect(await b.files.remove("/m/c")).toBe(true);
      expect(await a.files.move?.("/m/c", "/m/e")).toBe(false);
      expect(await a.files.exists("/m/e")).toBe(false);
      // Nor onto a file there: nothing moved (review of #486).
      await a.files.write("/m/f", [encode("f")]);
      expect(await readText(a, "/m/f")).toBe("f");
      await a.files.write("/m/g", [encode("unrelated")]);
      expect(await b.files.remove("/m/f")).toBe(true);
      expect(await a.files.move?.("/m/f", "/m/g")).toBe(false);
      expect(await readText(b, "/m/g")).toBe("unrelated");
      await b.files.write("/m/c", [encode("again")]);
      expect(await a.files.move?.("/m/c", "/m/e")).toBe(true);
      expect(await readText(b, "/m/e")).toBe("again");
    } finally {
      await a.close();
      await b.close();
    }
  });

  it("createExclusive takes the same Web Lock as a plain BrowserFilesApi on the root", async () => {
    const { root, a, af } = await twoStores("exclusive");
    const plain = new BrowserFilesApi({ rootHandle: root });
    /** Content that waits until released: the creating call holds its lock meanwhile. */
    const gates: Array<() => void> = [];
    const held = () => {
      let release = () => {};
      const gate = new Promise<void>((r) => {
        release = r;
      });
      gates.push(release);
      async function* content() {
        await gate;
        yield encode("x");
      }
      return { content: content(), release };
    };
    const heldLocks = async () =>
      new Set(((await navigator.locks.query()).held ?? []).map((l) => `${l.mode} ${l.name}`));
    const newLocks = async (before: Set<string>) =>
      [...(await heldLocks())].filter((l) => !before.has(l) && l.includes("/r/"));
    try {
      // The lock a plain BrowserFilesApi holds while creating a path...
      let before = await heldLocks();
      const p = held();
      const plainCreating = plain.createExclusive("/r/one.lock", p.content);
      await new Promise((r) => setTimeout(r, 50));
      const plainLocks = await newLocks(before);
      // ...this store, creating the same path now, finds held, and gives up at once.
      expect(await af.createExclusive("/r/one.lock", [encode("y")])).toBe(false);
      p.release();
      expect(await plainCreating).toBe(true);
      expect(await readText(a, "/r/one.lock")).toBe("x");

      // The lock this store holds while creating a path is the same one, in the same mode...
      before = await heldLocks();
      const q = held();
      const storeCreating = af.createExclusive("/r/two.lock", q.content);
      await new Promise((r) => setTimeout(r, 50));
      const storeLocks = await newLocks(before);
      expect(storeLocks).toEqual(plainLocks.map((l) => l.replace("/r/one.lock", "/r/two.lock")));
      expect(storeLocks).toHaveLength(1);
      // ...and a plain BrowserFilesApi creating that path meanwhile gives up.
      expect(await plain.createExclusive("/r/two.lock", [encode("z")])).toBe(false);
      q.release();
      expect(await storeCreating).toBe(true);
      expect(await readText(a, "/r/two.lock")).toBe("x");
    } finally {
      for (const release of gates) release();
      await a.close();
    }
  });

  it("appends after the other removed the file, or its folder (merge gate #225)", async () => {
    const { a, b } = await twoStores("append removed");
    try {
      await a.append?.("/r/log.jsonl", encode("1\n"));
      await a.close();
      expect(await b.files.remove("/r/log.jsonl")).toBe(true);
      await a.append?.("/r/log.jsonl", encode("2\n"));
      expect(await readText(a, "/r/log.jsonl")).toBe("2\n");
      await a.close();
      expect(await b.files.remove("/r")).toBe(true);
      await a.append?.("/r/log.jsonl", encode("3\n"));
      expect(await readText(a, "/r/log.jsonl")).toBe("3\n");
    } finally {
      await a.close();
      await b.close();
    }
  });

  it("lists nothing in a folder the other removed (merge gate #225)", async () => {
    const { a, b } = await twoStores("list removed");
    try {
      await a.files.write("/r/x/f.json", [encode("1")]);
      const names = async () => {
        const out: string[] = [];
        for await (const info of a.files.list("/r/x")) out.push(info.name);
        return out;
      };
      expect(await names()).toEqual(["f.json"]);
      expect(await b.files.remove("/r")).toBe(true);
      expect(await names()).toEqual([]);
    } finally {
      await a.close();
      await b.close();
    }
  });
});

describe("opfsRunStore writes", () => {
  it("a write whose content fails part-way fails, and keeps the file's old content (merge gate #225)", async () => {
    const store = await opfsRunStore({ root: await freshDir("page/write fails") });
    try {
      await store.files.write("/f.txt", [encode("OLD")]);
      async function* content() {
        yield encode("AAA");
        throw new DOMException("gone", "NotFoundError");
      }
      await expect(store.files.write("/f.txt", content())).rejects.toThrow("gone");
      expect(await readText(store, "/f.txt")).toBe("OLD");
    } finally {
      await store.close();
    }
  });
});

describe("opfsRunStore's list", () => {
  it("does not list Chromium's swap file of a file being rewritten (statewalker-fsm#320)", async () => {
    const store = await opfsRunStore({ root: await freshDir("page/list-while-rewritten") });
    try {
      await store.files.write("/d/f.json", [encode("{}")]);
      let release = () => {};
      const held = new Promise<void>((done) => {
        release = done;
      });
      let started = () => {};
      const writing = new Promise<void>((done) => {
        started = done;
      });
      async function* content() {
        yield encode('{"a":');
        started();
        await held;
        yield encode("1}");
      }
      const rewrite = store.files.write("/d/f.json", content());
      await writing;
      const names: string[] = [];
      for await (const info of store.files.list("/d")) names.push(info.name);
      release();
      await rewrite;
      expect(names).toEqual(["f.json"]);
      expect(await readText(store, "/d/f.json")).toBe('{"a":1}');
    } finally {
      await store.close();
    }
  });

  it("asks for its files' sizes several at once (statewalker-fsm#256)", async () => {
    // One by one, the run index of 1,000 entries took 0.4 s to list.
    let asking = 0;
    let most = 0;
    /** A directory handle whose files count the `getFile` calls in flight. */
    const counted = (dir: FileSystemDirectoryHandle): FileSystemDirectoryHandle =>
      new Proxy(dir, {
        get(target, key) {
          if (key === "getDirectoryHandle") {
            return async (name: string, options?: FileSystemGetDirectoryOptions) =>
              counted(await target.getDirectoryHandle(name, options));
          }
          if (key === "entries") {
            return async function* () {
              for await (const [name, child] of target.entries()) {
                if (child.kind === "directory") {
                  yield [name, counted(child as FileSystemDirectoryHandle)];
                  continue;
                }
                const file = child as FileSystemFileHandle;
                yield [
                  name,
                  new Proxy(file, {
                    get(t, k) {
                      if (k !== "getFile") {
                        const v = Reflect.get(t, k, t);
                        return typeof v === "function" ? v.bind(t) : v;
                      }
                      return async () => {
                        most = Math.max(most, ++asking);
                        try {
                          return await t.getFile();
                        } finally {
                          asking--;
                        }
                      };
                    },
                  }),
                ];
              }
            };
          }
          const value = Reflect.get(target, key, target);
          return typeof value === "function" ? value.bind(target) : value;
        },
      });
    const root = await freshDir("page/list-at-once");
    const plain = await opfsRunStore({ root });
    for (let i = 0; i < 40; i++) await plain.files.write(`/index/runs/r${i}.json`, [encode("{}")]);
    await plain.close();
    const store = await opfsRunStore({ root: counted(root) });
    try {
      const names: string[] = [];
      for await (const info of store.files.list("/index/runs")) names.push(info.name);
      expect(names).toHaveLength(40);
      expect(most).toBeGreaterThan(8);
    } finally {
      await store.close();
    }
  });
});
