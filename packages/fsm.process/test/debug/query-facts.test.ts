// History query facts kept between queries (statewalker-fsm#348): a second query on an unchanged
// run reads no log chunk again; a run that logged more is folded on from its last entry; every
// result matches a fresh derivation; the kept folds stay within their budget of entries.
import { setFlagsFromString } from "node:v8";
import { runInNewContext } from "node:vm";
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import { webrunVcs } from "../../src/adapters/vcs/index.ts";
import { chartLibrary } from "../../src/conformance/control-scenarios.ts";
import { filesRunStore, type RunStore } from "../../src/core/index.ts";
import { createEngineApi, createQueryFacts, QUERY_FACTS_ENTRIES } from "../../src/debug/index.ts";
import {
  createHistory,
  createStamper,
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
    const facts = createQueryFacts({ history: pages, endedAt: async () => ended });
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
    expect(pages.reads.map((r) => r.given)).toEqual([3]);
    // An ended run's facts never change: nothing is read for it again.
    pages.reads.length = 0;
    await check();
    expect(pages.reads).toEqual([]);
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
    const facts = createQueryFacts({ history: pages, endedAt: async () => undefined });
    const query = { name: "visits", state: "Work" } as const;
    const refused = await facts
      .query("r", query, narrowLimits(LIMITS, { maxEntries: 4 }))
      .catch((e) => e);
    expect(refused.limit).toBe("TooManyEntries");
    expect(pages.reads).toEqual([{ given: 5 }]);
    expect(await facts.query("r", query, LIMITS)).toEqual(queryHistory(run.entries, query));
    expect(pages.reads[1]).toEqual({ since: run.entries[4].stamp, given: 6 });
  });

  it("keep the runs queried last within their budget of entries", async () => {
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
        },
        endedAt: async () => undefined,
      },
      { entries: 12 },
    );
    const query = { name: "alive" } as const;
    await facts.query("a", query, LIMITS);
    expect(facts.kept()).toEqual(new Map([["a", 10]]));
    await facts.query("b", query, LIMITS);
    // a (10) and b (5) are over 12: a, queried longer ago, is dropped.
    expect(facts.kept()).toEqual(new Map([["b", 5]]));
    await facts.query("c", query, LIMITS);
    expect(facts.kept()).toEqual(
      new Map([
        ["b", 5],
        ["c", 5],
      ]),
    );
    // A run over the budget on its own is answered, not kept.
    runs.get("b")?.log(10);
    expect((await facts.query("b", query, LIMITS)).rows).toHaveLength(1);
    expect(facts.kept()).toEqual(new Map([["c", 5]]));
    facts.drop("c");
    expect(facts.kept()).toEqual(new Map());
  });

  it("hold about 0.37 KB an entry: a Durable Object's 50,000 in under 25 MiB", () => {
    setFlagsFromString("--expose-gc");
    const gc = runInNewContext("gc") as () => void;
    // A long run at the history query limits: steps that set a variable, and a child per 100.
    gc();
    const before = process.memoryUsage().heapUsed;
    const fold = new HistoryFactFold(NAMED_TABLES);
    {
      const run = growing();
      while (run.entries.length < QUERY_FACTS_ENTRIES - 200) run.log(100, true);
      for (const entry of run.entries) fold.add(entry);
      // The entries go: what stays is what the fold holds (their stamps among it).
      run.entries.length = 0;
    }
    gc();
    const held = process.memoryUsage().heapUsed - before;
    expect(fold.count).toBeGreaterThan(QUERY_FACTS_ENTRIES - 200);
    const perEntry = held / fold.count;
    // About 0.37 KB an entry, which `QUERY_FACTS_ENTRIES` and the Durable Object profile's 50,000
    // are sized by; 0.5 KB at most.
    expect(perEntry).toBeLessThan(512);
    console.log(`query facts: ${Math.round(perEntry)} B/entry, ${(held / 2 ** 20).toFixed(1)} MiB`);
  });
});
