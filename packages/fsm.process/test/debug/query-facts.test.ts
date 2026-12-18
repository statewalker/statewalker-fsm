// History query facts kept between queries (statewalker-fsm#348): a second query on an unchanged
// run reads no log chunk again; a run that logged more is folded on from its last entry; every
// result matches a fresh derivation; the kept folds stay within their budget of entries. A
// running run's fold keeps only the entries before the first one still being stored: those after
// it fold into a throwaway extension per query (statewalker-fsm#466).
import { setFlagsFromString } from "node:v8";
import { runInNewContext } from "node:vm";
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import { webrunVcs } from "../../src/adapters/vcs/index.ts";
import { chartLibrary } from "../../src/conformance/control-scenarios.ts";
import { fanLibrary } from "../../src/conformance/spawn-scenarios.ts";
import { filesRunStore, type RunStore } from "../../src/core/index.ts";
import { createEngineApi, createQueryFacts } from "../../src/debug/index.ts";
import {
  createHistory,
  createStamper,
  FOLD_ENTRY_BYTES,
  HISTORY_QUERY_LIMITS,
  type HistoryEntry,
  HistoryFactFold,
  HistoryQueryLimitError,
  NAMED_TABLES,
  type NamedHistoryQuery,
  narrowLimits,
  type PageQuery,
  queryFacts,
  queryHistory,
} from "../../src/history/index.ts";
import { engineFor, user } from "../helpers.ts";

/** `Count` loops `rounds` times in its `Loop` state, counting in `n`, then ends. */
const countLibrary = (rounds: number) =>
  chartLibrary(
    "Count",
    {
      transitions: [
        ["", "*", "Loop"],
        ["Loop", "again", "Loop"],
        ["Loop", "done", ""],
      ],
      states: [
        {
          key: "Loop",
          outputs: { variables: [{ name: "n", description: "The count." }] },
          events: { again: "Once more.", done: "Counted." },
        },
      ],
    },
    {
      "triggers/loop.ts": [
        `import { observe } from "@statewalker/fsm.process/triggers";`,
        `export const Loop = observe({ watch: ["var:n"] }, (d) => {`,
        `  const n = ((d.get("var:n") as number) ?? 0) + 1;`,
        `  return n < ${rounds} ? { event: "again", assign: { n } } : { event: "done", assign: { n } };`,
        `});`,
        ``,
      ].join("\n"),
    },
  );

/** A run store whose log chunk reads are counted. */
function countedStore(): { store: RunStore; chunkReads: string[] } {
  const store = filesRunStore(new MemFilesApi());
  const chunkReads: string[] = [];
  return {
    chunkReads,
    store: {
      ...store,
      files: new Proxy(store.files, {
        get(target, prop, receiver) {
          if (prop === "read") {
            return (path: string, options?: unknown) => {
              if (path.includes("/log/")) chunkReads.push(path);
              return target.read(path, options as never);
            };
          }
          return Reflect.get(target, prop, receiver);
        },
      }),
    },
  };
}

/** Every named query this run can be asked, at a few stamps. */
function queriesOf(entries: HistoryEntry[]): NamedHistoryQuery[] {
  const at = [undefined, entries[1]?.stamp, entries[Math.floor(entries.length / 2)]?.stamp];
  return [
    ...at.map((stamp) => ({ name: "alive" as const, ...(stamp ? { at: stamp } : {}) })),
    { name: "visits", state: "Loop" },
    { name: "visits", state: "Loop", instance: "root" },
    ...at.map((stamp) => ({
      name: "lastWrite" as const,
      instance: "root",
      variable: "n",
      ...(stamp ? { at: stamp } : {}),
    })),
  ];
}

describe("history queries on the engine API keep each run's facts", () => {
  it("read no log chunk again on a second query of an ended run, and match a fresh derivation", async () => {
    const { store, chunkReads } = countedStore();
    const history = createHistory(store, { vcs: webrunVcs({ reflog: false }), chunkEntries: 4 });
    const setup = await engineFor(countLibrary(30), {
      runStore: store,
      extensions: () => [history.extension],
    });
    const handle = await setup.engine.start({ process: setup.hash, actor: user, runId: "r1" });
    await handle.finished;
    await history.settled("r1");
    const api = createEngineApi({ engine: setup.engine, history });
    const entries = (await api.history(user, "r1")).entries;
    const queries = queriesOf(entries);

    chunkReads.length = 0;
    const first = await api.query(user, "r1", queries[0]);
    expect(new Set(chunkReads).size).toBeGreaterThan(10);
    expect(first).toEqual(queryHistory(entries, queries[0]));

    chunkReads.length = 0;
    for (const query of queries) {
      expect(await api.query(user, "r1", query)).toEqual(queryHistory(entries, query));
    }
    expect(chunkReads).toEqual([]);
  });

  it("still stops at the history query limits, which a later wider query reads on from", async () => {
    const { store } = countedStore();
    const history = createHistory(store, { vcs: webrunVcs({ reflog: false }) });
    const setup = await engineFor(countLibrary(5), {
      runStore: store,
      extensions: () => [history.extension],
    });
    const handle = await setup.engine.start({ process: setup.hash, actor: user, runId: "r1" });
    await handle.finished;
    await history.settled("r1");
    const api = createEngineApi({ engine: setup.engine, history });
    const entries = (await api.history(user, "r1")).entries;
    const query = { name: "visits", state: "Loop" } as const;
    const refused = await api.query(user, "r1", query, { maxEntries: 3 }).catch((e) => e);
    expect(refused).toBeInstanceOf(HistoryQueryLimitError);
    expect(refused.limit).toBe("TooManyEntries");
    expect(await api.query(user, "r1", query)).toEqual(queryHistory(entries, query));
  });
});

/**
 * `Fan` with two children whose handlers set `mark` and write `out.txt` at once: each `write`
 * entry carries the `mark` it set.
 */
function markLibrary() {
  return {
    ...fanLibrary(),
    "Child/handlers/main/work.ts": [
      `export async function Work(ctx: any) {`,
      `  ctx.variables.mark = String(ctx.item);`,
      `  await ctx.files.write("out.txt", String(ctx.item));`,
      `}`,
      ``,
    ].join("\n"),
  };
}

/**
 * A run store whose first log write of a `write` entry of `instance` waits until released: the
 * entry is stamped, but stored only then, after entries other instances stamped later.
 */
function heldWriteStore(instance: string) {
  const store = filesRunStore(new MemFilesApi());
  let release!: () => void;
  const released = new Promise<void>((resolve) => {
    release = resolve;
  });
  let held: ((stamp: string) => void) | undefined;
  const holding = new Promise<string>((resolve) => {
    held = resolve;
  });
  const decoder = new TextDecoder();
  const files = new Proxy(store.files, {
    get(target, prop, receiver) {
      if (prop !== "write") return Reflect.get(target, prop, receiver);
      return async (path: string, content: Iterable<Uint8Array>, ...rest: unknown[]) => {
        if (held && path.includes(`/instances/${instance}/log/`)) {
          const extents = [...content];
          const lines = extents
            .map((e) => decoder.decode(e))
            .join("")
            .trimEnd()
            .split("\n");
          const last = JSON.parse(lines.at(-1) as string) as HistoryEntry;
          content = extents;
          if (last.type === "write") {
            const hit = held;
            held = undefined;
            hit(last.stamp);
            await released;
          }
        }
        return (target.write as (...args: unknown[]) => Promise<unknown>)(path, content, ...rest);
      };
    },
  });
  if (store.append) throw new Error("the test holds whole-chunk writes: a store without append");
  return { store: { ...store, files } as RunStore, holding, release };
}

describe("history queries on the engine API while instances log at once (statewalker-fsm#466)", () => {
  it("answer an entry stored after a later one, while the run still runs", async () => {
    const { store, holding, release } = heldWriteStore("root.1");
    const history = createHistory(store, { vcs: webrunVcs({ reflog: false }) });
    const setup = await engineFor(markLibrary(), {
      runStore: store,
      extensions: () => [history.extension],
    });
    const fan = [...setup.bundles.values()].find((b) => b.manifest.name === "Fan");
    const handle = await setup.engine.start({
      process: fan?.manifest.hash as string,
      actor: user,
      runId: "r1",
      parameters: { items: ["a", "b"] },
    });
    const api = createEngineApi({ engine: setup.engine, history });
    const stored = async () => (await history.page("r1")).entries;
    const mark = (instance: string) => ({ name: "lastWrite", instance, variable: "mark" }) as const;

    // root.1's `write` (stamped s1) waits; root.2's (s2 > s1) is stored.
    const s1 = await holding;
    const later = async () =>
      (await stored()).some((e) => e.instance === "root.2" && e.type === "write" && e.stamp > s1);
    for (let i = 0; i < 500 && !(await later()); i++) await new Promise((r) => setTimeout(r, 5));
    expect(await later()).toBe(true);
    // Held there: the run runs until the test lets it go on.
    handle.control.hold();
    const window = await stored();
    expect(window.some((e) => e.stamp === s1)).toBe(false);
    for (const query of [mark("root.1"), mark("root.2"), { name: "alive" } as const])
      expect(await api.query(user, "r1", query)).toEqual(queryHistory(window, query));
    expect((await api.query(user, "r1", mark("root.1"))).rows).toEqual([]);

    // s1 is stored now, before s2: the run still runs.
    release();
    for (let i = 0; i < 500 && !(await stored()).some((e) => e.stamp === s1); i++)
      await new Promise((r) => setTimeout(r, 5));
    const after = await stored();
    expect(after.some((e) => e.stamp === s1)).toBe(true);
    expect(setup.engine.handle("r1")).toBeDefined();
    for (const query of [mark("root.1"), mark("root.2"), { name: "alive" } as const])
      expect(await api.query(user, "r1", query)).toEqual(queryHistory(after, query));
    expect((await api.query(user, "r1", mark("root.1"))).rows[0]).toMatchObject({ value: "a" });

    handle.control.release();
    await handle.finished;
    await history.settled("r1");
    const all = await stored();
    for (const query of [mark("root.1"), mark("root.2"), { name: "alive" } as const])
      expect(await api.query(user, "r1", query)).toEqual(queryHistory(all, query));
  });

  it("know nothing stored once an append failed: its line may be stored with the next (merge gate of #472)", async () => {
    // A store without `append` rewrites the whole chunk: a failed write leaves its line in the
    // chunk held, and the instance's next entry stores it, after entries stamped later.
    const base = filesRunStore(new MemFilesApi());
    const decoder = new TextDecoder();
    let failed: string | undefined;
    let seen: string | undefined | null = null;
    let history: ReturnType<typeof createHistory> | undefined;
    const files = new Proxy(base.files, {
      get(target, prop, receiver) {
        if (prop !== "write") return Reflect.get(target, prop, receiver);
        return async (path: string, content: Iterable<Uint8Array>, ...rest: unknown[]) => {
          if (failed === undefined && path.includes("/instances/root.1/log/")) {
            const extents = [...content];
            const text = extents
              .map((e) => decoder.decode(e))
              .join("")
              .trimEnd();
            const last = JSON.parse(text.split("\n").at(-1) as string) as HistoryEntry;
            content = extents;
            if (last.type === "write") {
              failed = last.stamp;
              // Looked at once the history knows the append failed.
              setTimeout(() => {
                seen = history?.storedThrough("r1");
              }, 0);
              throw new Error("a store that failed once");
            }
          }
          return (target.write as (...args: unknown[]) => Promise<unknown>)(path, content, ...rest);
        };
      },
    });
    const store = { ...base, files } as RunStore;
    history = createHistory(store, { vcs: webrunVcs({ reflog: false }) });
    const setup = await engineFor(markLibrary(), {
      runStore: store,
      extensions: () => [(history as ReturnType<typeof createHistory>).extension],
    });
    const fan = [...setup.bundles.values()].find((b) => b.manifest.name === "Fan");
    const handle = await setup.engine.start({
      process: fan?.manifest.hash as string,
      actor: user,
      runId: "r1",
      parameters: { items: ["a", "b"] },
    });
    await handle.finished;
    await history.settled("r1");
    expect(failed).toBeDefined();
    expect(seen).toBeUndefined();
  });
});

/** A history `root` writes as it runs: a step into `Work` per round, each setting `n`. */
function growing() {
  let t = Date.UTC(2026, 11, 15);
  const stamp = createStamper({ now: () => t++ });
  const actor = { kind: "person" as const, id: "me" };
  const entries: HistoryEntry[] = [
    {
      type: "start",
      stamp: stamp(),
      instance: "root",
      process: "Main",
      hash: "h1",
      variables: { n: 0 },
      actor,
    },
  ];
  let round = 0;
  return {
    entries,
    /** Logs `count` more rounds; `child` spawns `root.<round>` in the last one. */
    log(count: number, child = false) {
      for (let i = 0; i < count; i++) {
        round++;
        entries.push({
          type: "step",
          stamp: stamp(),
          instance: "root",
          step: round,
          event: "again",
          source: "trigger",
          visits: { Main: 1, Work: round },
          from: ["Main", "Work"],
          to: ["Main", "Work"],
          variables: { set: { n: round % 3 === 0 ? { at: [round] } : round } },
        } as HistoryEntry);
      }
      if (child) {
        const instance = `root.${round}`;
        entries.push(
          {
            type: "start",
            stamp: stamp(),
            instance,
            process: "Child",
            hash: "h2",
            variables: {},
            actor,
            parent: { instance: "root", state: "Work", visit: round },
          } as HistoryEntry,
          {
            type: "step",
            stamp: stamp(),
            instance,
            step: 0,
            event: "",
            source: "start",
            visits: { Work: 1 },
            from: [],
            to: ["Work"],
            variables: { set: { n: "child" } },
          } as HistoryEntry,
        );
      }
    },
    end() {
      entries.push({
        type: "end",
        stamp: stamp(),
        instance: "root",
        status: "completed",
        event: "done",
      } as HistoryEntry);
    },
  };
}

/** A `page` over `entries` (as `History.page` reads them), counting the entries it gives. */
function pagesOf(entries: HistoryEntry[]) {
  const reads: { since?: string; given: number }[] = [];
  return {
    reads,
    async page(_run: string, query: PageQuery = {}) {
      const after = entries.filter((e) => query.since === undefined || e.stamp > query.since);
      const limit = query.limit ?? after.length;
      const page = after.slice(0, limit);
      reads.push({ ...(query.since ? { since: query.since } : {}), given: page.length });
      return { entries: page, ...(after.length > limit ? { next: page.at(-1)?.stamp } : {}) };
    },
  };
}

const LIMITS = HISTORY_QUERY_LIMITS;

describe("the facts kept for history queries", () => {
  it("fold on from the last entry read, and match a fresh derivation after each append", async () => {
    const run = growing();
    run.log(3);
    const pages = pagesOf(run.entries);
    let ended: string | undefined;
    const facts = createQueryFacts({
      history: {
        page: pages.page,
        storedThrough: () => (ended ? undefined : run.entries.at(-1)?.stamp),
      },
      endedAt: async () => ended,
    });
    const check = async () => {
      for (const query of [
        ...queriesOf(run.entries),
        { name: "visits", state: "Work", instance: "root.6" } as const,
        { name: "lastWrite", instance: "root.6", variable: "n" } as const,
      ]) {
        expect(await facts.query("r", query, LIMITS)).toEqual(queryHistory(run.entries, query));
      }
    };
    await check();
    expect(pages.reads[0]).toEqual({ given: 4 });

    run.log(3, true);
    pages.reads.length = 0;
    await check();
    // The first query read the 5 new entries after the last one folded; the others, none.
    expect(pages.reads[0]).toEqual({ since: run.entries[3].stamp, given: 5 });
    expect(pages.reads.slice(1).every((r) => r.given === 0)).toBe(true);

    run.log(2);
    run.end();
    ended = "c1";
    pages.reads.length = 0;
    await check();
    // Folded while it ran, each entry only once every entry before it was stored: once ended, the
    // run is folded on from its last entry, never again from its first.
    expect(pages.reads.map((r) => r.given)).toEqual([3]);
    // An ended run's facts never change: nothing is read for it again.
    pages.reads.length = 0;
    await check();
    expect(pages.reads).toEqual([]);
  });

  it("never pass over an entry stored late while the run runs (statewalker-fsm#466)", async () => {
    // Instances log at once: `root.3`'s step is stamped before `root`'s last but stored after it.
    const run = growing();
    run.log(3, true);
    run.log(2);
    const late = run.entries.findIndex((e) => e.instance === "root.3" && e.type === "step");
    const stored = run.entries.filter((_, i) => i !== late);
    const pages = pagesOf(stored);
    /** Stored without a gap through the entry before the late one, until it is stored. */
    let through: string | undefined = run.entries[late - 1].stamp;
    const facts = createQueryFacts({
      history: { page: pages.page, storedThrough: () => through },
      endedAt: async () => undefined,
    });
    const query = { name: "lastWrite", instance: "root.3", variable: "n" } as const;
    // In the window: the entries after the late one are answered, not kept.
    expect(await facts.query("r", query, LIMITS)).toEqual(queryHistory(stored, query));
    expect(facts.kept().get("r")?.entries).toBe(late);
    expect(await facts.query("r", { name: "alive" }, LIMITS)).toEqual(
      queryHistory(stored, { name: "alive" }),
    );
    // Now stored; the run still runs.
    stored.splice(late, 0, run.entries[late]);
    through = run.entries.at(-1)?.stamp;
    pages.reads.length = 0;
    expect(await facts.query("r", query, LIMITS)).toEqual(queryHistory(run.entries, query));
    expect((await facts.query("r", query, LIMITS)).rows[0]).toMatchObject({ value: "child" });
    // Read on from the last entry kept: the late one, and those after it again.
    expect(pages.reads[0]).toEqual({
      since: run.entries[late - 1].stamp,
      given: run.entries.length - late,
    });
    expect(facts.kept().get("r")?.entries).toBe(run.entries.length);
  });

  it("fold a run this history does not record as before: again from its first entry once it ended", async () => {
    const run = growing();
    run.log(3, true);
    run.log(2);
    const late = run.entries.findIndex((e) => e.instance === "root.3" && e.type === "step");
    const stored = run.entries.filter((_, i) => i !== late);
    const pages = pagesOf(stored);
    let ended: string | undefined;
    // No horizon: nothing of the run is written here, yet an entry is stored late.
    const facts = createQueryFacts({
      history: { page: pages.page, storedThrough: () => undefined },
      endedAt: async () => ended,
    });
    const query = { name: "lastWrite", instance: "root.3", variable: "n" } as const;
    await facts.query("r", query, LIMITS);
    stored.splice(late, 0, run.entries[late]);
    run.end();
    stored.push(run.entries.at(-1) as HistoryEntry);
    ended = "c1";
    pages.reads.length = 0;
    expect(await facts.query("r", query, LIMITS)).toEqual(queryHistory(run.entries, query));
    expect(pages.reads.map((r) => r.given)).toEqual([run.entries.length]);
    pages.reads.length = 0;
    expect((await facts.query("r", query, LIMITS)).rows[0]).toMatchObject({ value: "child" });
    expect(pages.reads).toEqual([]);
  });

  it("extend a fold for one read, and leave it as it was", () => {
    const run = growing();
    run.log(4, true);
    run.log(3, true);
    run.end();
    const all = run.entries;
    for (let cut = 0; cut <= all.length; cut++) {
      const fold = new HistoryFactFold(NAMED_TABLES);
      for (const entry of all.slice(0, cut)) fold.add(entry);
      const before = all.slice(0, cut);
      const kept = { count: fold.count, bytes: fold.bytes, facts: fold.facts };
      for (const query of queriesOf(all)) {
        expect(fold.extended(all.slice(cut), (f) => queryFacts(f, query))).toEqual(
          queryHistory(all, query),
        );
        expect({ count: fold.count, bytes: fold.bytes, facts: fold.facts }).toEqual(kept);
        if (cut > 0) expect(queryFacts(fold, query)).toEqual(queryHistory(before, query));
      }
      // Undone, it folds on as if never extended.
      for (const entry of all.slice(cut)) fold.add(entry);
      for (const query of queriesOf(all))
        expect(queryFacts(fold, query)).toEqual(queryHistory(all, query));
    }
    const fold = new HistoryFactFold(NAMED_TABLES).add(all[0]);
    expect(() => fold.extended([all[2], all[1]], () => 0)).toThrow(RangeError);
    expect(fold.count).toBe(1);
  });

  it("are a fold equal to the facts derived at once, cut at any entry", () => {
    const run = growing();
    run.log(4, true);
    run.log(3);
    run.end();
    const all = run.entries;
    for (let cut = 0; cut <= all.length; cut++) {
      const fold = new HistoryFactFold(NAMED_TABLES);
      for (const entry of all.slice(0, cut)) fold.add(entry);
      for (const entry of all.slice(cut)) fold.add(entry);
      expect(fold.count).toBe(all.length);
      for (const query of queriesOf(all))
        expect(queryFacts(fold, query)).toEqual(queryHistory(all, query));
    }
    const fold = new HistoryFactFold(NAMED_TABLES);
    expect(() => fold.add(all[1]).add(all[0])).toThrow(RangeError);
  });

  it("read only as far as the limits, and on from there under wider ones", async () => {
    const run = growing();
    run.log(10);
    const pages = pagesOf(run.entries);
    const facts = createQueryFacts({
      history: { page: pages.page, storedThrough: () => undefined },
      endedAt: async () => undefined,
    });
    const query = { name: "visits", state: "Work" } as const;
    const refused = await facts
      .query("r", query, narrowLimits(LIMITS, { maxEntries: 4 }))
      .catch((e) => e);
    expect(refused.limit).toBe("TooManyEntries");
    expect(pages.reads).toEqual([{ given: 5 }]);
    expect(await facts.query("r", query, LIMITS)).toEqual(queryHistory(run.entries, query));
    expect(pages.reads[1]).toEqual({ since: run.entries[4].stamp, given: 6 });
  });

  it("keep the runs queried last within their budget of bytes", async () => {
    const runs = new Map<string, ReturnType<typeof growing>>();
    for (const [name, rounds] of [
      ["a", 9],
      ["b", 4],
      ["c", 4],
    ] as const) {
      const run = growing();
      run.log(rounds);
      runs.set(name, run);
    }
    const facts = createQueryFacts(
      {
        history: {
          page: (run, query) =>
            pagesOf((runs.get(run) as ReturnType<typeof growing>).entries).page(run, query),
          storedThrough: () => undefined,
        },
        endedAt: async () => undefined,
      },
      // Room for 12 entries with their short values.
      { bytes: 12 * (FOLD_ENTRY_BYTES + 4) },
    );
    const entries = (kept: Map<string, { entries: number }>) =>
      new Map([...kept].map(([run, { entries }]) => [run, entries]));
    const query = { name: "alive" } as const;
    await facts.query("a", query, LIMITS);
    expect(entries(facts.kept())).toEqual(new Map([["a", 10]]));
    // Its entries, and 4 bytes a character of the values' text ("1", "{at:[3]}", ...).
    expect(facts.kept().get("a")?.bytes).toBe(10 * FOLD_ENTRY_BYTES + 4 * 1 + 4 * (6 * 1 + 3 * 8));
    await facts.query("b", query, LIMITS);
    // a (10) and b (5) are over 12: a, queried longer ago, is dropped.
    expect(entries(facts.kept())).toEqual(new Map([["b", 5]]));
    await facts.query("c", query, LIMITS);
    expect(entries(facts.kept())).toEqual(
      new Map([
        ["b", 5],
        ["c", 5],
      ]),
    );
    // A run over the budget on its own is answered, not kept.
    runs.get("b")?.log(10);
    expect((await facts.query("b", query, LIMITS)).rows).toHaveLength(1);
    expect(entries(facts.kept())).toEqual(new Map([["c", 5]]));
    facts.drop("c");
    expect(facts.kept()).toEqual(new Map());
  });

  /** The heap a fold of `entries` holds once they are gone, and the fold. */
  function heldBy(log: (run: ReturnType<typeof growing>) => void) {
    setFlagsFromString("--expose-gc");
    const gc = runInNewContext("gc") as () => void;
    gc();
    const before = process.memoryUsage().heapUsed;
    const fold = new HistoryFactFold(NAMED_TABLES);
    {
      const run = growing();
      log(run);
      // As read from a log: parsed, nothing shared with the test's own values.
      for (const entry of run.entries) fold.add(JSON.parse(JSON.stringify(entry)));
      run.entries.length = 0;
    }
    gc();
    return { held: process.memoryUsage().heapUsed - before, fold };
  }

  it("hold about 0.37 KB an entry with small values, within their own estimate", () => {
    // A long run at the history query limits: steps that set a variable, and a child per 100.
    const { held, fold } = heldBy((run) => {
      while (run.entries.length < 100_000 - 200) run.log(100, true);
    });
    const perEntry = held / fold.count;
    console.log(`query facts: ${Math.round(perEntry)} B/entry, ${(held / 2 ** 20).toFixed(1)} MiB`);
    // About 0.37 KB an entry, which `FOLD_ENTRY_BYTES` rounds up.
    expect(perEntry).toBeLessThan(FOLD_ENTRY_BYTES);
    expect(held).toBeLessThan(fold.bytes);
  });

  it("count the values they keep: large ones within their own estimate too", () => {
    const { held, fold } = heldBy((run) => {
      run.log(1);
      for (let i = 0; i < 20_000; i++) {
        const last = run.entries.at(-1) as HistoryEntry & { variables: { set: object } };
        run.log(1);
        // Each step sets `n` to a 1 KB text of its own.
        (run.entries.at(-1) as typeof last).variables = {
          set: { n: `${i}`.padEnd(1024, "x") },
        };
      }
    });
    console.log(`query facts, 1 KB values: ${Math.round(held / fold.count)} B/entry`);
    expect(held).toBeGreaterThan(fold.count * 1024);
    expect(held).toBeLessThan(fold.bytes);
  });
});
