import { readText } from "@statewalker/webrun-files";
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import { filesRunStore, manualClock } from "../../src/core/index.ts";
import { createHistory, createStamper, type HistoryEntry } from "../../src/history/index.ts";

const actor = { kind: "person" as const, id: "me" };

function steps(stamp: () => string, count: number, first = 1): HistoryEntry[] {
  return Array.from({ length: count }, (_, i) => ({
    stamp: stamp(),
    type: "step" as const,
    instance: "root",
    step: first + i,
    event: "next",
    visits: { A: first + i + 1 },
    source: "trigger" as const,
    from: ["P", "A"],
    to: ["P", "A"],
  }));
}

async function collect(iterable: AsyncIterable<HistoryEntry>): Promise<HistoryEntry[]> {
  const out: HistoryEntry[] = [];
  for await (const entry of iterable) out.push(entry);
  return out;
}

function setup(options: { chunkEntries?: number; chunkBytes?: number } = {}) {
  const files = new MemFilesApi();
  const history = createHistory(filesRunStore(files), options);
  const stamp = createStamper(manualClock(Date.UTC(2026, 0, 1)));
  return { files, history, stamp };
}

describe("history log", () => {
  it("appends each entry to the current chunk at once, as JSONL named by its first stamp", async () => {
    const { files, history, stamp } = setup();
    const writer = history.writer("r1", "root");
    const [a, b] = steps(stamp, 2);
    await writer.append(a);
    const chunk = `/runs/r1/instances/root/log/${a.stamp}.jsonl`;
    const read = () => readText(files, chunk);
    // Layout 2 (statewalker-fsm#243): a line holds no `instance`, its folder names it.
    const line = ({ instance: _instance, ...rest }: typeof a) => JSON.stringify(rest);
    expect(await read()).toBe(`${line(a)}\n`);
    await writer.append(b);
    expect(await read()).toBe(`${line(a)}\n${line(b)}\n`);
  });

  it("starts a new chunk at the entry limit and reads across chunks in order", async () => {
    const { files, history, stamp } = setup({ chunkEntries: 3 });
    const all = steps(stamp, 7);
    await history.writer("r1", "root").consume(
      (async function* () {
        yield* all;
      })(),
    );
    const names: string[] = [];
    for await (const f of files.list("/runs/r1/instances/root/log")) names.push(f.name);
    expect(names).toEqual([all[0], all[3], all[6]].map((e) => `${e.stamp}.jsonl`));
    expect(await collect(history.entries("r1", "root"))).toEqual(all);
  });

  it("starts a new chunk at the byte limit", async () => {
    const { files, history, stamp } = setup({ chunkBytes: 300 });
    const writer = history.writer("r1", "root");
    for (const entry of steps(stamp, 5)) await writer.append(entry);
    const names: string[] = [];
    for await (const f of files.list("/runs/r1/instances/root/log")) names.push(f.name);
    expect(names.length).toBeGreaterThan(1);
    expect((await collect(history.entries("r1", "root"))).length).toBe(5);
  });

  it("continues right after `since`, also from the middle of a chunk", async () => {
    const { history, stamp } = setup({ chunkEntries: 2 });
    const all = steps(stamp, 5);
    await history.writer("r1", "root").consume(
      (async function* () {
        yield* all;
      })(),
    );
    expect(await collect(history.entries("r1", "root", all[2].stamp))).toEqual(all.slice(3));
    expect(await collect(history.entries("r1", "root", all[1].stamp))).toEqual(all.slice(2));
    expect(await collect(history.entries("r1", "root", all[4].stamp))).toEqual([]);
  });

  it("follows a live instance until its end entry", async () => {
    const { history, stamp } = setup({ chunkEntries: 2 });
    const writer = history.writer("r1", "root");
    const [a, b, c] = steps(stamp, 3);
    await writer.append(a);
    const followed = collect(history.entries("r1", "root", undefined, { follow: true }));
    await writer.append(b);
    await writer.append(c);
    const end: HistoryEntry = {
      stamp: stamp(),
      type: "end",
      instance: "root",
      status: "completed",
      event: "next",
    };
    await writer.append(end);
    expect(await followed).toEqual([a, b, c, end]);
  });

  it("stops following when the signal aborts", async () => {
    const { history, stamp } = setup();
    const writer = history.writer("r1", "root");
    const [a] = steps(stamp, 1);
    await writer.append({
      stamp: a.stamp,
      type: "start",
      instance: "root",
      process: "P",
      hash: "h",
      variables: {},
      actor,
    });
    const controller = new AbortController();
    const followed = collect(
      history.entries("r1", "root", undefined, { follow: true, signal: controller.signal }),
    );
    await new Promise((resolve) => setTimeout(resolve, 5));
    controller.abort();
    expect((await followed).map((e) => e.type)).toEqual(["start"]);
  });

  it("appends through the run store's append when it has one, instead of rewriting", async () => {
    const files = new MemFilesApi();
    const calls: string[] = [];
    const store = {
      files: {
        ...files,
        read: files.read.bind(files),
        list: files.list.bind(files),
        exists: files.exists.bind(files),
        remove: files.remove.bind(files),
        write: async (path: string, content: Iterable<Uint8Array>) => {
          calls.push(`write ${path}`);
          await files.write(path, content);
        },
      },
      async append(path: string, bytes: Uint8Array) {
        calls.push(`append ${path}`);
        const old = (await files.exists(path)) ? await readText(files, path) : "";
        await files.write(path, [new TextEncoder().encode(old + new TextDecoder().decode(bytes))]);
      },
    };
    const history = createHistory(store);
    const stamp = createStamper(manualClock(Date.UTC(2026, 0, 1)));
    const all = steps(stamp, 3);
    const writer = history.writer("r1", "root");
    for (const entry of all) await writer.append(entry);
    const chunk = `/runs/r1/instances/root/log/${all[0].stamp}.jsonl`;
    expect(calls).toEqual([`append ${chunk}`, `append ${chunk}`, `append ${chunk}`]);
    expect(await collect(history.entries("r1", "root"))).toEqual(all);
  });

  it("does not read a line that is still being appended", async () => {
    const { files, history, stamp } = setup();
    const [a, b] = steps(stamp, 2);
    const half = JSON.stringify(b).slice(0, 20);
    await files.write(`/runs/r1/instances/root/log/${a.stamp}.jsonl`, [
      new TextEncoder().encode(`${JSON.stringify(a)}\n${half}`),
    ]);
    expect(await collect(history.entries("r1", "root"))).toEqual([a]);
  });

  it("returns at once when following from the stamp of an instance's end entry", async () => {
    const { history, stamp } = setup();
    const writer = history.writer("r1", "root");
    const end: HistoryEntry = {
      stamp: stamp(),
      type: "end",
      instance: "root",
      status: "completed",
      event: "done",
    };
    await writer.append(end);
    const signal = AbortSignal.timeout(1000);
    expect(
      await collect(history.entries("r1", "root", end.stamp, { follow: true, signal })),
    ).toEqual([]);
    expect(signal.aborted).toBe(false);
  });
});

describe("appends at once", () => {
  it("keep every entry when the store rewrites whole chunks and writes finish out of order", async () => {
    const files = new MemFilesApi();
    // The first write is slow: without serialized appends it lands last, with the shorter text.
    let writes = 0;
    const slow = {
      ...files,
      read: files.read.bind(files),
      list: files.list.bind(files),
      exists: files.exists.bind(files),
      remove: files.remove.bind(files),
      async write(path: string, content: Iterable<Uint8Array>) {
        const chunks = [...content];
        if (writes++ === 0) await new Promise((r) => setTimeout(r, 20));
        return files.write(path, chunks);
      },
    };
    const history = createHistory(filesRunStore(slow));
    const writer = history.writer("r1", "root");
    const [a, b] = steps(createStamper(manualClock(0)), 2);
    await Promise.all([writer.append(a), writer.append(b)]);
    expect((await collect(history.entries("r1", "root"))).map((e) => e.stamp)).toEqual([
      a.stamp,
      b.stamp,
    ]);
  });
});

describe("reading a log backwards (statewalker-fsm#235)", () => {
  it("gives an instance's entries newest first, across chunks, before a stamp or all", async () => {
    const { history, stamp } = setup({ chunkEntries: 3 });
    const all = steps(stamp, 7);
    await history.writer("r1", "root").consume(
      (async function* () {
        yield* all;
      })(),
    );
    expect(await collect(history.entriesBefore("r1", "root"))).toEqual([...all].reverse());
    expect(await collect(history.entriesBefore("r1", "root", all[4].stamp))).toEqual(
      all.slice(0, 4).reverse(),
    );
    expect(await collect(history.entriesBefore("r1", "root", all[0].stamp))).toEqual([]);
    expect(await collect(history.entriesBefore("r1", "nobody"))).toEqual([]);
  });

  it("reads only the chunks it reaches", async () => {
    const files = new MemFilesApi();
    const reads: string[] = [];
    const store = filesRunStore(files);
    const counted = {
      ...store,
      files: new Proxy(files, {
        get(target, prop, receiver) {
          if (prop === "read") {
            return (path: string, options?: unknown) => {
              reads.push(path);
              return target.read(path, options as never);
            };
          }
          return Reflect.get(target, prop, receiver);
        },
      }),
    };
    const history = createHistory(counted, { chunkEntries: 3 });
    const stamp = createStamper(manualClock(Date.UTC(2026, 0, 1)));
    await history.writer("r1", "root").consume(
      (async function* () {
        yield* steps(stamp, 9);
      })(),
    );
    reads.length = 0;
    const newest: HistoryEntry[] = [];
    for await (const entry of history.entriesBefore("r1", "root")) {
      newest.push(entry);
      if (newest.length === 2) break;
    }
    expect(reads).toHaveLength(1);
  });
});

describe("a page costs what it holds, not the log's length (statewalker-fsm#248)", () => {
  /** A history over a memory store that counts the names listed in log folders. */
  function counting(options: { chunkEntries?: number } = {}) {
    const files = new MemFilesApi();
    const listed = { names: 0 };
    const store = filesRunStore(files);
    const counted = {
      ...store,
      files: new Proxy(files, {
        get(target, prop, receiver) {
          if (prop === "list") {
            return async function* (path: string, opts?: unknown) {
              for await (const entry of target.list(path, opts as never)) {
                if (path.endsWith("/log")) listed.names++;
                yield entry;
              }
            };
          }
          return Reflect.get(target, prop, receiver);
        },
      }),
    };
    const history = createHistory(counted, options);
    const stamp = createStamper(manualClock(Date.UTC(2026, 0, 1)));
    return { files, store: counted, history, stamp, listed };
  }

  const write = (
    writer: { consume(e: AsyncIterable<HistoryEntry>): Promise<void> },
    all: HistoryEntry[],
  ) =>
    writer.consume(
      (async function* () {
        yield* all;
      })(),
    );

  it("reads a whole history page by page listing its chunks about once", async () => {
    const { history, stamp, listed } = counting({ chunkEntries: 2 });
    const all = steps(stamp, 200);
    await write(history.writer("r1", "root"), all);
    listed.names = 0;
    const read: HistoryEntry[] = [];
    let since: string | undefined;
    for (;;) {
      const page = await history.page("r1", { ...(since ? { since } : {}), limit: 5 });
      read.push(...page.entries);
      if (!page.next) break;
      since = page.next;
    }
    expect(read).toEqual(all);
    // 100 chunks, 40 pages: listing them on every page would name 4,000.
    expect(listed.names).toBeLessThanOrEqual(3 * 100);
  });

  it("reads the last page of a long log without listing its chunks again", async () => {
    const { history, stamp, listed } = counting({ chunkEntries: 2 });
    const all = steps(stamp, 200);
    await write(history.writer("r1", "root"), all);
    await history.lastPage("r1", { limit: 3 });
    listed.names = 0;
    for (let i = 0; i < 10; i++) {
      const page = await history.page("r1", { since: all[100 + i].stamp, limit: 3 });
      expect(page.entries).toEqual(all.slice(101 + i, 104 + i));
    }
    expect(listed.names).toBe(0);
  });

  it("sees the chunks another history writes to the same store", async () => {
    const { store, history, stamp } = counting({ chunkEntries: 2 });
    const other = createHistory(store, { chunkEntries: 2 });
    const all = steps(stamp, 9);
    await write(other.writer("r1", "root"), all.slice(0, 3));
    expect(await collect(history.entries("r1", "root"))).toEqual(all.slice(0, 3));
    expect((await history.lastPage("r1", { limit: 2 })).entries).toEqual(all.slice(1, 3));
    await write(other.writer("r1", "root"), all.slice(3));
    expect(await collect(history.entries("r1", "root", all[1].stamp))).toEqual(all.slice(2));
    expect(await collect(history.entriesBefore("r1", "root"))).toEqual([...all].reverse());
    expect((await history.page("r1", { since: all[5].stamp })).entries).toEqual(all.slice(6));
  });

  it("reads a run folder removed and written again as it is now", async () => {
    const { files, store, history, stamp } = counting({ chunkEntries: 2 });
    const first = steps(stamp, 5);
    await write(history.writer("r1", "root"), first);
    expect(await collect(history.entries("r1", "root"))).toEqual(first);
    await files.remove("/runs/r1");
    const again = steps(stamp, 3);
    await write(createHistory(store, { chunkEntries: 2 }).writer("r1", "root"), again);
    expect(await collect(history.entries("r1", "root"))).toEqual(again);
    expect(await collect(history.entriesBefore("r1", "root"))).toEqual([...again].reverse());
  });
});

describe("a chunk this log starts is kept through a listing that misses it (statewalker-fsm#258)", () => {
  it("reads an instance that ended in a chunk whose first write a reader raced", async () => {
    const files = new MemFilesApi();
    const store = filesRunStore(files);
    // Writes take a while, as on Node: a reader lists the folder before the chunk is there.
    const slow = {
      ...store,
      files: new Proxy(files, {
        get(target, prop, receiver) {
          if (prop === "write") {
            return async (path: string, content: never) => {
              await new Promise((r) => setTimeout(r, 20));
              return target.write(path, content);
            };
          }
          const value = Reflect.get(target, prop, receiver);
          return typeof value === "function" ? value.bind(target) : value;
        },
      }),
    };
    const history = createHistory(slow);
    const stamp = createStamper(manualClock(Date.UTC(2026, 0, 1)));
    expect(await collect(history.entries("r1", "root"))).toEqual([]);
    const writer = history.writer("r1", "root");
    const [a, b] = steps(stamp, 2);
    const pending = writer.append(a);
    await new Promise((r) => setTimeout(r, 1));
    await collect(history.entries("r1", "root"));
    await pending;
    await writer.append(b);
    const end = {
      stamp: stamp(),
      type: "end",
      instance: "root",
      status: "completed",
      event: "done",
    } as HistoryEntry;
    await writer.append(end);
    expect(await collect(history.entries("r1", "root"))).toEqual([a, b, end]);
    expect(await collect(history.entriesBefore("r1", "root"))).toEqual([end, b, a]);
    expect((await history.page("r1")).entries).toEqual([a, b, end]);
  });
});

describe("history log reads", () => {
  it("close the chunk they read when the reader stops early (#278 gate, H1)", async () => {
    const files = new MemFilesApi();
    let open = 0;
    // A store that reads one byte at a time and counts the reads not finished or closed.
    const counted = new Proxy(files, {
      get(target, key) {
        const value = Reflect.get(target, key) as unknown;
        if (key !== "read") return typeof value === "function" ? value.bind(target) : value;
        return (path: string, options?: { start?: number; length?: number }) =>
          (async function* () {
            open++;
            try {
              for await (const chunk of target.read(path, options)) {
                for (const byte of chunk) yield Uint8Array.of(byte);
              }
            } finally {
              open--;
            }
          })();
      },
    });
    const history = createHistory(filesRunStore(counted as MemFilesApi));
    const stamp = createStamper(manualClock(Date.UTC(2026, 0, 1)));
    const writer = history.writer("r1", "root");
    for (const entry of steps(stamp, 3)) await writer.append(entry);
    for await (const _ of history.entries("r1", "root")) break;
    for await (const _ of history.entriesBefore("r1", "root")) break;
    expect(open).toBe(0);
  });
});
