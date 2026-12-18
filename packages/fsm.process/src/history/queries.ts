// History queries (statewalker-root#647): a run's history as Datalog facts, and the named queries
// over them. Facts are derived from the entries in stamp order, one table per entry kind, keyed by
// each entry's position `N` in that order; spans (an instance's life, a visit, a variable's value)
// carry their end as a position too (`OPEN` while open), so "alive at", "active at" and "the last
// write before" need no negation. Every query runs within limits: the entries it reads, then the
// engine's facts, iterations and time.
import {
  Database,
  ExecutionError,
  type ExecutionErrorKind,
  type ParamValue,
  type RunLimits,
} from "../datalog/index.ts";
import type { HistoryEntry, VariableChanges } from "./entries.ts";

/** The end of a span still open at the history's last entry. */
export const OPEN = Number.MAX_SAFE_INTEGER;

/** What one history query may cost: the entries it reads, and the Datalog run's limits. */
export type HistoryQueryLimits = RunLimits & {
  /** History entries the query reads at most. */
  maxEntries: number;
};

/**
 * The host's default limits (statewalker-root#639: history queries run within the run limits).
 * 100,000 entries is the scale scenario's history; a host may lower them, and a query may lower
 * the host's, never raise them.
 */
export const HISTORY_QUERY_LIMITS: HistoryQueryLimits = {
  maxEntries: 100_000,
  maxFacts: 1_000_000,
  maxIterations: 100,
  maxTimeMs: 2_000,
};

/** The narrower of two sets of limits, field by field. */
export function narrowLimits(
  limits: HistoryQueryLimits,
  narrower: Partial<HistoryQueryLimits> = {},
): HistoryQueryLimits {
  const out = { ...limits };
  for (const key of Object.keys(out) as (keyof HistoryQueryLimits)[]) {
    const value = narrower[key];
    if (value !== undefined && value < out[key]) out[key] = value;
  }
  return out;
}

/** A history query stopped at one of its limits. */
export class HistoryQueryLimitError extends Error {
  readonly limit: "TooManyEntries" | ExecutionErrorKind;
  constructor(limit: "TooManyEntries" | ExecutionErrorKind) {
    super(`the history query stopped at its limit: ${limit}`);
    this.name = "HistoryQueryLimitError";
    this.limit = limit;
  }
}

/** The named history queries and their arguments. */
export type NamedHistoryQuery =
  /** The instances alive at a stamp (the last entry when absent): started, not yet ended. */
  | { name: "alive"; at?: string }
  /** The visits of a state, in one instance or in every one. */
  | { name: "visits"; state: string; instance?: string }
  /** The last change of an instance's variable at or before a stamp (the last entry when absent). */
  | { name: "lastWrite"; instance: string; variable: string; at?: string };

/** The rows of each named query. Stamps are those of history entries, for a debugger to jump to. */
export type HistoryQueryRows = {
  alive: { instance: string; process: string; started: string }[];
  visits: { instance: string; state: string; visit: number; from: string; to?: string }[];
  lastWrite: {
    instance: string;
    variable: string;
    stamp: string;
    /** The value written; absent when the change removed the variable. */
    value?: unknown;
    removed?: true;
  }[];
};

export type HistoryQueryResult<Q extends NamedHistoryQuery = NamedHistoryQuery> = {
  name: Q["name"];
  rows: HistoryQueryRows[Q["name"]];
};

/**
 * A value as a term: scalars as themselves (integers as integers), anything else (a non-integer
 * number, an object, an array) as its text, which is only compared, never read back.
 */
function termOf(value: unknown): ParamValue {
  if (value === null || typeof value === "string" || typeof value === "boolean") return value;
  if (typeof value === "number" && Number.isSafeInteger(value)) return value;
  if (value === undefined) return null;
  return textOf(value);
}

/** A structured value's canonical text (object keys sorted), for comparing values. */
function textOf(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(textOf).join(",")}]`;
  if (value !== null && typeof value === "object") {
    const keys = Object.keys(value).sort();
    return `{${keys.map((k) => `${k}:${textOf((value as Record<string, unknown>)[k])}`).join(",")}}`;
  }
  return typeof value === "string" ? `"${value}"` : String(value);
}

/** The tables of a history's facts (see `historyFacts`). */
export type HistoryFactTable =
  | "entry"
  | "start"
  | "child"
  | "life"
  | "ended"
  | "step"
  | "entered"
  | "visit"
  | "change"
  | "value"
  | "wrote"
  | "removed"
  | "request"
  | "answered"
  | "closed"
  | "agent";

/** Every table of a history's facts. */
export const HISTORY_FACT_TABLES: readonly HistoryFactTable[] = [
  "entry",
  "start",
  "child",
  "life",
  "ended",
  "step",
  "entered",
  "visit",
  "change",
  "value",
  "wrote",
  "removed",
  "request",
  "answered",
  "closed",
  "agent",
];

/**
 * The tables each named query reads (statewalker-fsm#348): a query's database holds only these,
 * and a fold kept for the named queries only the tables any of them reads.
 */
export const NAMED_QUERY_TABLES: Record<NamedHistoryQuery["name"], readonly HistoryFactTable[]> = {
  alive: ["life", "start"],
  visits: ["visit"],
  lastWrite: ["change"],
};

/** The tables any named query reads. */
export const NAMED_TABLES: readonly HistoryFactTable[] = [
  ...new Set(Object.values(NAMED_QUERY_TABLES).flat()),
];

/**
 * The bytes a fold of the named queries' tables holds an entry, beside its values: 369 measured
 * (test/debug/query-facts.test.ts), rounded up.
 */
export const FOLD_ENTRY_BYTES = 400;

/** One change of a variable: set (with its value) or removed, until its next change. */
type Change = {
  n: number;
  instance: string;
  variable: string;
  until: number;
  /** Whether it set the variable (to `value`), not removed it. */
  set: boolean;
  value?: unknown;
};

/** One visit of a state, from the entry that entered it to the one that left it (or OPEN). */
type Visit = { instance: string; state: string; visit: number; from: number; to: number };

/**
 * A history's facts, folded from its entries one at a time in stamp order (statewalker-fsm#348):
 * a fold kept between queries goes on with the entries logged since its last one, and nothing
 * folded is derived again. Spans (an instance's life, a visit, a variable's value) close as later
 * entries come, and become facts only when a database is made. It keeps the tables it is made for
 * and each entry's stamp, never the entries.
 */
export class HistoryFactFold {
  /** Each folded entry's stamp, by position. */
  readonly stamps: string[] = [];
  private readonly tables: ReadonlySet<HistoryFactTable>;
  /** The facts no later entry changes, by table. */
  private readonly rows = new Map<HistoryFactTable, ParamValue[][]>();
  private readonly born = new Map<string, number>();
  private readonly died = new Map<string, number>();
  /** Every variable change, in order; each one's `until` is set by the next change of it. */
  private readonly changes: Change[] = [];
  /** The last change of each instance's variable, by instance and variable. */
  private readonly lastChange = new Map<string, Change>();
  /** Each instance's variables as folded so far (their text), to find what a migration changed. */
  private readonly variables = new Map<string, Map<string, string>>();
  /** Every visit, and each instance's active visits by state. */
  private readonly visits: Visit[] = [];
  private readonly active = new Map<string, Map<string, Visit>>();
  /** Facts held: rows, spans and changes. */
  private held = 0;
  /** Characters of the values' text held: each value kept, and its text. */
  private valueChars = 0;
  /** While `extended` folds: how to undo each change of a fact folded before (newest last). */
  private undo?: (() => void)[];

  constructor(tables: Iterable<HistoryFactTable> = HISTORY_FACT_TABLES) {
    this.tables = new Set(tables);
  }

  /** Entries folded. */
  get count(): number {
    return this.stamps.length;
  }

  /** The last folded entry's stamp. */
  get last(): string | undefined {
    return this.stamps.at(-1);
  }

  /** The facts the fold holds, of every table it keeps. */
  get facts(): number {
    return this.held;
  }

  /**
   * An estimate of the bytes the fold holds (statewalker-fsm#348): `FOLD_ENTRY_BYTES` an entry,
   * and 4 bytes a character of each variable value's text (the value kept, and its text), so a
   * run that writes large values counts for them. Never less than the heap it holds, as
   * test/debug/query-facts.test.ts measures.
   */
  get bytes(): number {
    return this.stamps.length * FOLD_ENTRY_BYTES + this.valueChars * 4;
  }

  private put(table: HistoryFactTable, ...values: ParamValue[]) {
    if (!this.tables.has(table)) return;
    let rows = this.rows.get(table);
    if (!rows) {
      rows = [];
      this.rows.set(table, rows);
    }
    rows.push(values);
    this.held++;
  }

  /**
   * `read` over the fold extended with `entries`, which follow its last one; the fold is then
   * left as it was (statewalker-fsm#466). A kept fold of a running run holds only the entries
   * before the first one still being stored: those after it are folded for one query this way.
   */
  extended<T>(entries: readonly HistoryEntry[], read: (fold: this) => T): T {
    if (this.undo) throw new Error("a fold is extended one read at a time");
    const lengths = {
      stamps: this.stamps.length,
      changes: this.changes.length,
      visits: this.visits.length,
      held: this.held,
      valueChars: this.valueChars,
      rows: new Map([...this.rows].map(([table, rows]) => [table, rows.length])),
    };
    const undo: (() => void)[] = [];
    this.undo = undo;
    try {
      for (const entry of entries) this.add(entry);
      return read(this);
    } finally {
      this.undo = undefined;
      for (let i = undo.length - 1; i >= 0; i--) undo[i]();
      this.stamps.length = lengths.stamps;
      this.changes.length = lengths.changes;
      this.visits.length = lengths.visits;
      this.held = lengths.held;
      this.valueChars = lengths.valueChars;
      for (const [table, rows] of this.rows) rows.length = lengths.rows.get(table) ?? 0;
    }
  }

  /** Sets a map's key, undoably while `extended` folds. */
  private setIn<K, V>(map: Map<K, V>, key: K, value: V) {
    if (this.undo) {
      if (map.has(key)) {
        const was = map.get(key) as V;
        this.undo.push(() => map.set(key, was));
      } else this.undo.push(() => map.delete(key));
    }
    map.set(key, value);
  }

  /** Deletes a map's key, undoably while `extended` folds (its place in the order aside). */
  private deleteIn<K, V>(map: Map<K, V>, key: K) {
    if (this.undo && map.has(key)) {
      const was = map.get(key) as V;
      this.undo.push(() => map.set(key, was));
    }
    map.delete(key);
  }

  /**
   * A map whose order a query's facts follow, about to change while `extended` folds: it is put
   * back whole, in its order.
   */
  private keep<K, V>(map: Map<K, V>) {
    if (!this.undo) return;
    const was = [...map];
    this.undo.push(() => {
      map.clear();
      for (const [key, value] of was) map.set(key, value);
    });
  }

  /** Sets where a span folded before ends, undoably while `extended` folds. */
  private closeAt(span: { to: number } | { until: number }, n: number) {
    if ("to" in span) {
      const was = span.to;
      this.undo?.push(() => {
        span.to = was;
      });
      span.to = n;
    } else {
      const was = span.until;
      this.undo?.push(() => {
        span.until = was;
      });
      span.until = n;
    }
  }

  /** Folds the next entry: it follows the last one folded. */
  add(entry: HistoryEntry): this {
    const last = this.last;
    if (last !== undefined && entry.stamp <= last)
      throw new RangeError(`history entry ${entry.stamp} does not follow ${last}`);
    const n = this.stamps.length;
    this.stamps.push(entry.stamp);
    const { instance } = entry;
    this.put("entry", n, entry.stamp, instance, entry.type);
    if (this.tables.has("visit")) this.addVisits(n, entry);
    if (this.tables.has("change") || this.tables.has("value")) this.addChanges(n, entry);
    switch (entry.type) {
      case "start":
        if (this.tables.has("life") && !this.born.has(instance)) this.held++;
        this.setIn(this.born, instance, n);
        this.put("start", n, instance, entry.process, entry.hash);
        if (entry.parent)
          this.put(
            "child",
            instance,
            entry.parent.instance,
            entry.parent.state,
            entry.parent.visit,
          );
        break;
      case "end":
        this.setIn(this.died, instance, n);
        this.put("ended", n, instance, entry.status);
        break;
      case "step":
        this.put("step", n, instance, entry.step, entry.event, entry.source);
        for (const [state, visit] of Object.entries(entry.visits))
          this.put("entered", n, instance, state, visit);
        break;
      case "write":
        this.put(
          entry.content === null ? "removed" : "wrote",
          n,
          instance,
          entry.path,
          entry.shared === true,
        );
        break;
      case "request":
        this.put("request", n, instance, entry.state, entry.visit, entry.request.id);
        break;
      case "answer":
        this.put("answered", n, instance, entry.id);
        break;
      case "close":
        this.put("closed", n, instance, entry.id, entry.status);
        break;
      case "agent":
        this.put("agent", n, instance, entry.state, entry.visit);
        break;
    }
    return this;
  }

  /**
   * The visits an entry began and ended, as the timeline's `VisitFold` folds them, by position: a
   * step leaves the states not on its path and those it enters again, and enters its `visits`; an
   * end leaves every state; a migration leaves the states not on its new path and enters those of
   * it not active yet.
   */
  private addVisits(n: number, entry: HistoryEntry) {
    const { instance } = entry;
    let open = this.active.get(instance);
    if (!open) {
      open = new Map();
      this.setIn(this.active, instance, open);
    } else this.keep(open);
    const active = open;
    const close = (state: string) => {
      const visit = active.get(state);
      if (!visit) return;
      this.closeAt(visit, n);
      active.delete(state);
    };
    const enter = (state: string, visit: number) => {
      const row: Visit = { instance, state, visit, from: n, to: OPEN };
      active.set(state, row);
      this.visits.push(row);
      this.held++;
    };
    if (entry.type === "step") {
      const to = new Set(entry.to);
      for (const state of [...active.keys()])
        if (!to.has(state) || Object.hasOwn(entry.visits, state)) close(state);
      for (const [state, visit] of Object.entries(entry.visits)) enter(state, visit);
    } else if (entry.type === "end") {
      for (const state of [...active.keys()]) close(state);
      this.deleteIn(this.active, instance);
    } else if (entry.type === "migrate") {
      const path = entry.snapshot.machine.path;
      for (const state of [...active.keys()]) if (!path.includes(state)) close(state);
      for (const state of path)
        if (!active.has(state)) enter(state, entry.snapshot.visits[state] ?? 1);
    }
  }

  /**
   * The variable changes an entry made: a start's variables are all set; an entry with
   * `variables` carries its own; a migration (statewalker-root#663) changed those its snapshot
   * holds with another value and removed those it no longer holds, found against the instance's
   * variables as folded so far.
   */
  private addChanges(n: number, entry: HistoryEntry) {
    const { instance } = entry;
    let vars = this.variables.get(instance);
    if (!vars) {
      vars = new Map();
      this.setIn(this.variables, instance, vars);
    }
    let change: VariableChanges | undefined;
    if (entry.type === "start") change = { set: entry.variables };
    else if (entry.type === "migrate") {
      const after = entry.snapshot.variables ?? {};
      const set: Record<string, unknown> = {};
      for (const [name, value] of Object.entries(after))
        if (vars.get(name) !== textOf(value)) set[name] = value;
      const unset = [...vars.keys()].filter((name) => !Object.hasOwn(after, name));
      change = { set, unset };
    } else if ("variables" in entry && entry.variables) change = entry.variables as VariableChanges;
    if (!change) return;
    this.keep(vars);
    const set = change.set ?? {};
    const unset = change.unset ?? [];
    for (const name of unset) vars.delete(name);
    for (const [name, value] of Object.entries(set)) {
      const text = textOf(value);
      vars.set(name, text);
      this.valueChars += text.length;
    }
    if (this.tables.has("change")) {
      const touched: [string, { value: unknown } | undefined][] = [
        ...Object.entries(set).map(([name, value]): [string, { value: unknown }] => [
          name,
          { value },
        ]),
        ...unset.map((name): [string, undefined] => [name, undefined]),
      ];
      for (const [variable, value] of touched) {
        const key = `${instance}\u0000${variable}`;
        const previous = this.lastChange.get(key);
        if (previous) this.closeAt(previous, n);
        const next: Change = value
          ? { n, instance, variable, until: OPEN, set: true, value: value.value }
          : { n, instance, variable, until: OPEN, set: false };
        this.setIn(this.lastChange, key, next);
        this.changes.push(next);
        this.held++;
      }
    }
    for (const [variable, value] of Object.entries(set))
      this.put("value", n, instance, variable, termOf(value));
  }

  /** The stamp at a position (undefined for OPEN). */
  stampOf(n: unknown): string | undefined {
    return n === OPEN ? undefined : this.stamps[n as number];
  }

  /** The change of an instance's variable that the entry at position `n` made, if any. */
  changeAt(n: number, instance: string, variable: string): Change | undefined {
    let lo = 0;
    let hi = this.changes.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (this.changes[mid].n < n) lo = mid + 1;
      else hi = mid;
    }
    for (let i = lo; i < this.changes.length && this.changes[i].n === n; i++) {
      const change = this.changes[i];
      if (change.instance === instance && change.variable === variable) return change;
    }
    return undefined;
  }

  /** The facts of `tables` (every table the fold keeps when absent), as a Datalog database. */
  database(
    limits: Partial<RunLimits> = {},
    tables: Iterable<HistoryFactTable> = this.tables,
  ): Database {
    const db = new Database(limits);
    for (const table of tables) {
      if (!this.tables.has(table)) throw new RangeError(`this fold keeps no ${table} facts`);
      switch (table) {
        case "life":
          for (const [instance, from] of this.born)
            db.add("life", instance, from, this.died.get(instance) ?? OPEN);
          break;
        case "change":
          for (const { n, instance, variable, until } of this.changes)
            db.add("change", n, instance, variable, until);
          break;
        case "visit":
          for (const v of this.visits) db.add("visit", v.instance, v.state, v.visit, v.from, v.to);
          break;
        default:
          for (const row of this.rows.get(table) ?? []) db.add(table, ...row);
      }
    }
    return db;
  }
}

/**
 * The facts of a history, as a Datalog database (its rules included):
 *
 * - `entry(N, Stamp, Instance, Type)`: every entry, at its position N.
 * - `start(N, Instance, Process, Hash)`; `child(Instance, Parent, State, Visit)`.
 * - `life(Instance, From, To)`: from its `start` to its `end` (OPEN while alive).
 * - `ended(N, Instance, Status)`.
 * - `step(N, Instance, Step, Event, Source)`; `entered(N, Instance, State, Visit)`.
 * - `visit(Instance, State, Visit, From, To)`: from the step that entered it to the entry that
 *   left it (OPEN while active).
 * - `change(N, Instance, Variable, Until)`: a variable set or removed, until its next change;
 *   `value(N, Instance, Variable, Value)` for a set (`Value` a scalar, or a structured value's
 *   text).
 * - `wrote(N, Instance, Path, Shared)`, `removed(N, Instance, Path, Shared)`: files.
 * - `request(N, Instance, State, Visit, Id)`, `answered(N, Instance, Id)`,
 *   `closed(N, Instance, Id, Status)`: input requests.
 * - `agent(N, Instance, State, Visit)`: agent calls.
 */
export function historyFacts(
  entries: readonly HistoryEntry[],
  limits: Partial<RunLimits> = {},
): Database {
  const fold = new HistoryFactFold();
  for (const entry of entries) fold.add(entry);
  return fold.database(limits);
}

/** The position of the last entry at or before `stamp` (-1: before the first; last when absent). */
export function positionAt(entries: readonly (HistoryEntry | string)[], stamp?: string): number {
  if (stamp === undefined) return entries.length - 1;
  const stampOf = (x: HistoryEntry | string) => (typeof x === "string" ? x : x.stamp);
  let lo = 0;
  let hi = entries.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (stampOf(entries[mid]) <= stamp) lo = mid + 1;
    else hi = mid;
  }
  return lo - 1;
}

/** The string arguments each named query takes, and whether each is required. */
const ARGUMENTS: Record<NamedHistoryQuery["name"], Record<string, boolean>> = {
  alive: { at: false },
  visits: { state: true, instance: false },
  lastWrite: { instance: true, variable: true, at: false },
};

/** Refuses a query that is not one of the named ones, as a caller across a wire may send. */
export function checkHistoryQuery(query: NamedHistoryQuery) {
  const args = Object.hasOwn(ARGUMENTS, query?.name) ? ARGUMENTS[query.name] : undefined;
  if (!args) throw new TypeError(`no history query named ${String(query?.name)}`);
  for (const [key, value] of Object.entries(query)) {
    if (key === "name") continue;
    if (!(key in args)) throw new TypeError(`history query ${query.name}: no argument ${key}`);
    if (value !== undefined && typeof value !== "string")
      throw new TypeError(`history query ${query.name}: ${key} is not a string`);
  }
  for (const [key, required] of Object.entries(args)) {
    if (required && typeof (query as Record<string, unknown>)[key] !== "string")
      throw new TypeError(`history query ${query.name}: ${key} is required`);
  }
}

/** A named query run over a history's entries (in stamp order), within `limits`. */
export function queryHistory<Q extends NamedHistoryQuery>(
  entries: readonly HistoryEntry[],
  query: Q,
  limits: HistoryQueryLimits = HISTORY_QUERY_LIMITS,
): HistoryQueryResult<Q> {
  checkHistoryQuery(query);
  if (entries.length > limits.maxEntries) throw new HistoryQueryLimitError("TooManyEntries");
  const fold = new HistoryFactFold(NAMED_QUERY_TABLES[query.name]);
  for (const entry of entries) fold.add(entry);
  return queryFacts(fold, query, limits);
}

/**
 * A named query over a fold of a history's facts (statewalker-fsm#348), within `limits`: the
 * fold's entries count against `maxEntries`, and the facts of the tables the query reads
 * (`NAMED_QUERY_TABLES`, which the fold must keep) against `maxFacts`.
 */
export function queryFacts<Q extends NamedHistoryQuery>(
  fold: HistoryFactFold,
  query: Q,
  limits: HistoryQueryLimits = HISTORY_QUERY_LIMITS,
): HistoryQueryResult<Q> {
  checkHistoryQuery(query);
  if (fold.count > limits.maxEntries) throw new HistoryQueryLimitError("TooManyEntries");
  const { maxEntries: _entries, ...run } = limits;
  try {
    const db = fold.database(run, NAMED_QUERY_TABLES[query.name]);
    const rows = namedRows(db, fold, query);
    return { name: query.name, rows } as HistoryQueryResult<Q>;
  } catch (error) {
    if (
      error instanceof ExecutionError &&
      (error.kind === "TooManyFacts" ||
        error.kind === "TooManyIterations" ||
        error.kind === "Timeout")
    )
      throw new HistoryQueryLimitError(error.kind);
    throw error;
  }
}

function namedRows(
  db: Database,
  fold: HistoryFactFold,
  query: NamedHistoryQuery,
): HistoryQueryRows[keyof HistoryQueryRows] {
  const stampOf = (n: unknown) => fold.stampOf(n);
  switch (query.name) {
    case "alive": {
      const at = positionAt(fold.stamps, query.at);
      return db
        .query("r($i, $p, $a) <- life($i, $a, $b), start($a, $i, $p, $h), $a <= {at}, $b > {at}", {
          params: { at },
        })
        .map(([instance, process, from]) => ({
          instance: instance as string,
          process: process as string,
          started: stampOf(from) as string,
        }))
        .sort((a, b) => (a.started < b.started ? -1 : a.started > b.started ? 1 : 0));
    }
    case "visits": {
      const rows =
        query.instance === undefined
          ? db.query("r($i, $v, $a, $b) <- visit($i, {state}, $v, $a, $b)", {
              params: { state: query.state },
            })
          : db.query("r($i, $v, $a, $b) <- visit($i, {state}, $v, $a, $b), $i == {instance}", {
              params: { state: query.state, instance: query.instance },
            });
      return rows
        .map(([instance, visit, from, to]) => {
          const end = stampOf(to);
          return {
            instance: instance as string,
            state: query.state,
            visit: visit as number,
            from: stampOf(from) as string,
            ...(end !== undefined ? { to: end } : {}),
          };
        })
        .sort((a, b) => (a.from < b.from ? -1 : a.from > b.from ? 1 : 0));
    }
    case "lastWrite": {
      const at = positionAt(fold.stamps, query.at);
      return db
        .query("r($n) <- change($n, {instance}, {variable}, $u), $n <= {at}, $u > {at}", {
          params: { instance: query.instance, variable: query.variable, at },
        })
        .map(([n]) => {
          const change = fold.changeAt(n as number, query.instance, query.variable);
          const stamp = stampOf(n) as string;
          const base = { instance: query.instance, variable: query.variable, stamp };
          return change?.set
            ? { ...base, value: structuredClone(change.value) }
            : { ...base, removed: true as const };
        });
    }
  }
}
