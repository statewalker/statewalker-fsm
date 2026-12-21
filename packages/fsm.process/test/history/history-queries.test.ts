// History queries (statewalker-root#647): a run's history as Datalog facts and the named queries
// over them, within their limits.
import { describe, expect, it } from "vitest";
import {
  createStamper,
  HISTORY_QUERY_LIMITS,
  type HistoryEntry,
  type HistoryQueryLimitError,
  historyFacts,
  narrowLimits,
  OPEN,
  positionAt,
  queryHistory,
} from "../../src/history/index.ts";

const actor = { kind: "person" as const, id: "me" };

/**
 * A run: `root` starts, loops `Work` twice (setting `n`), spawns `root.1` from its second visit,
 * removes `n`, and ends; `root.1` ends before it.
 */
function run(): HistoryEntry[] {
  let t = Date.UTC(2026, 11, 15);
  const stamp = createStamper({ now: () => t++ });
  const s = () => stamp();
  return [
    {
      type: "start",
      stamp: s(),
      instance: "root",
      process: "Main",
      hash: "h1",
      variables: { n: 0 },
      actor,
    },
    {
      type: "step",
      stamp: s(),
      instance: "root",
      step: 0,
      event: "",
      source: "start",
      visits: { Main: 1, Work: 1 },
      from: [],
      to: ["Main", "Work"],
    },
    {
      type: "step",
      stamp: s(),
      instance: "root",
      step: 1,
      event: "again",
      source: "trigger",
      visits: { Work: 2 },
      from: ["Main", "Work"],
      to: ["Main", "Work"],
      variables: { set: { n: 1 } },
    },
    {
      type: "start",
      stamp: s(),
      instance: "root.1",
      process: "Child",
      hash: "h2",
      variables: {},
      actor,
      parent: { instance: "root", state: "Work", visit: 2 },
    },
    {
      type: "step",
      stamp: s(),
      instance: "root.1",
      step: 0,
      event: "",
      source: "start",
      visits: { Child: 1 },
      from: [],
      to: ["Child"],
    },
    {
      type: "step",
      stamp: s(),
      instance: "root",
      step: 2,
      event: "again",
      source: "trigger",
      visits: { Work: 3 },
      from: ["Main", "Work"],
      to: ["Main", "Work"],
      variables: { set: { n: { deep: [1, 2] } } },
    },
    { type: "end", stamp: s(), instance: "root.1", status: "completed", event: "done" },
    {
      type: "write",
      stamp: s(),
      instance: "root",
      path: "notes.md",
      content: "hi",
      variables: { unset: ["n"] },
    },
    { type: "end", stamp: s(), instance: "root", status: "completed", event: "done" },
  ] as HistoryEntry[];
}

describe("history facts", () => {
  it("derive one table per entry kind, keyed by position, and spans closed by position", () => {
    const entries = run();
    const db = historyFacts(entries);
    expect(db.query("r($i, $a, $b) <- life($i, $a, $b)")).toEqual(
      expect.arrayContaining([
        ["root", 0, 8],
        ["root.1", 3, 6],
      ]),
    );
    expect(db.query("r($i, $p, $s, $v) <- child($i, $p, $s, $v)")).toEqual([
      ["root.1", "root", "Work", 2],
    ]);
    expect(db.query('r($v, $a, $b) <- visit("root", "Work", $v, $a, $b)')).toEqual(
      expect.arrayContaining([
        [1, 1, 2],
        [2, 2, 5],
        [3, 5, 8],
      ]),
    );
    expect(db.query('r($n, $u) <- change($n, "root", "n", $u)')).toEqual(
      expect.arrayContaining([
        [0, 2],
        [2, 5],
        [5, 7],
        [7, OPEN],
      ]),
    );
    expect(db.query('r($v) <- value(5, "root", "n", $v)')).toEqual([["{deep:[1,2]}"]]);
    expect(db.query('r($n, $p) <- wrote($n, "root", $p, false)')).toEqual([[7, "notes.md"]]);
    expect(db.query('r($n, $s) <- ended($n, "root.1", $s)')).toEqual([[6, "completed"]]);
  });

  it("answer free rules over the same facts: the states a child's parent was in", () => {
    const db = historyFacts(run()).define(
      "spawnedIn($c, $s) <- child($c, $p, $s, $v), visit($p, $s, $v, $a, $b);",
    );
    expect(db.query("r($c, $s) <- spawnedIn($c, $s)")).toEqual([["root.1", "Work"]]);
  });
});

describe("named history queries", () => {
  it("alive: the instances started and not ended at a stamp", () => {
    const entries = run();
    const alive = (at?: string) =>
      queryHistory(entries, { name: "alive", ...(at ? { at } : {}) }).rows.map(
        (r) => (r as { instance: string }).instance,
      );
    expect(alive(entries[4].stamp)).toEqual(["root", "root.1"]);
    expect(alive(entries[6].stamp)).toEqual(["root"]);
    expect(alive(entries[2].stamp)).toEqual(["root"]);
    expect(alive()).toEqual([]);
    expect(alive("00000000T000000000Z-0000")).toEqual([]);
    expect(queryHistory(entries, { name: "alive", at: entries[4].stamp }).rows[1]).toEqual({
      instance: "root.1",
      process: "Child",
      started: entries[3].stamp,
    });
  });

  it("visits: every visit of a state with the stamps that began and ended it", () => {
    const entries = run();
    expect(queryHistory(entries, { name: "visits", state: "Work" }).rows).toEqual([
      { instance: "root", state: "Work", visit: 1, from: entries[1].stamp, to: entries[2].stamp },
      { instance: "root", state: "Work", visit: 2, from: entries[2].stamp, to: entries[5].stamp },
      { instance: "root", state: "Work", visit: 3, from: entries[5].stamp, to: entries[8].stamp },
    ]);
    expect(
      queryHistory(entries.slice(0, 5), { name: "visits", state: "Child", instance: "root.1" })
        .rows,
    ).toEqual([{ instance: "root.1", state: "Child", visit: 1, from: entries[4].stamp }]);
    expect(
      queryHistory(entries, { name: "visits", state: "Child", instance: "root" }).rows,
    ).toEqual([]);
  });

  it("lastWrite: the last change of a variable at or before a stamp", () => {
    const entries = run();
    const last = (at?: string) =>
      queryHistory(entries, {
        name: "lastWrite",
        instance: "root",
        variable: "n",
        ...(at ? { at } : {}),
      }).rows;
    expect(last(entries[1].stamp)).toEqual([
      { instance: "root", variable: "n", stamp: entries[0].stamp, value: 0 },
    ]);
    expect(last(entries[6].stamp)).toEqual([
      { instance: "root", variable: "n", stamp: entries[5].stamp, value: { deep: [1, 2] } },
    ]);
    expect(last()).toEqual([
      { instance: "root", variable: "n", stamp: entries[7].stamp, removed: true },
    ]);
  });

  it("stop at their limits, which a query only narrows", () => {
    const entries = run();
    const query = { name: "visits", state: "Work" } as const;
    const limited = (limits: Partial<typeof HISTORY_QUERY_LIMITS>) => {
      try {
        queryHistory(entries, query, narrowLimits(HISTORY_QUERY_LIMITS, limits));
        return undefined;
      } catch (error) {
        return (error as HistoryQueryLimitError).limit;
      }
    };
    expect(limited({ maxEntries: 8 })).toBe("TooManyEntries");
    // `maxFacts` counts the facts of the tables the query reads (statewalker-fsm#348): `visits`
    // reads the 5 `visit` facts only, not every table of the run (which once stopped it at 10).
    expect(limited({ maxFacts: 5 })).toBe("TooManyFacts");
    expect(limited({ maxFacts: 6 })).toBeUndefined();
    expect(limited({ maxEntries: 9 })).toBeUndefined();
    expect(narrowLimits(HISTORY_QUERY_LIMITS, { maxEntries: 10 ** 9, maxTimeMs: 5 })).toEqual({
      ...HISTORY_QUERY_LIMITS,
      maxTimeMs: 5,
    });
  });

  it("positionAt: the last entry at or before a stamp", () => {
    const entries = run();
    expect(positionAt(entries)).toBe(8);
    expect(positionAt(entries, entries[3].stamp)).toBe(3);
    expect(positionAt([], entries[3].stamp)).toBe(-1);
  });
});

describe("a named query's arguments", () => {
  it("are checked, as a caller across a wire may send anything", () => {
    const entries = run();
    const bad = (query: unknown) => () => queryHistory(entries, query as never);
    expect(bad({ name: "everything" })).toThrow(/no history query named everything/);
    expect(bad({ name: "toString" })).toThrow(/no history query/);
    expect(bad(undefined)).toThrow(TypeError);
    expect(bad({ name: "visits" })).toThrow(/state is required/);
    expect(bad({ name: "visits", state: 1 })).toThrow(/state is not a string/);
    expect(bad({ name: "alive", rules: "x" })).toThrow(/no argument rules/);
  });
});

describe("a migration", () => {
  it("is a change of the variables its snapshot changed or dropped", () => {
    let t = Date.UTC(2026, 11, 15);
    const stamp = createStamper({ now: () => t++ });
    const start = {
      type: "start",
      stamp: stamp(),
      instance: "root",
      process: "Main",
      hash: "h1",
      variables: { x: 1, y: "keep", z: true },
      actor,
    };
    const migrate = {
      type: "migrate",
      stamp: stamp(),
      instance: "root",
      snapshot: { variables: { x: 2, y: "keep" }, machine: { path: [] }, visits: {} },
    };
    const entries = [start, migrate] as unknown as HistoryEntry[];
    const last = (variable: string) =>
      queryHistory(entries, { name: "lastWrite", instance: "root", variable }).rows;
    expect(last("x")).toEqual([
      { instance: "root", variable: "x", stamp: migrate.stamp, value: 2 },
    ]);
    expect(last("y")).toEqual([
      { instance: "root", variable: "y", stamp: start.stamp, value: "keep" },
    ]);
    expect(last("z")).toEqual([
      { instance: "root", variable: "z", stamp: migrate.stamp, removed: true },
    ]);
  });
});
