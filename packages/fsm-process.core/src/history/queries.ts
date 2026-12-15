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
import { VisitFold } from "./visits.ts";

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

/**
 * The variable changes each entry made, by position: a start's variables are all set; an entry
 * with `variables` carries its own; a migration (statewalker-root#663) changed those its snapshot
 * holds with another value and removed those it no longer holds, found against each instance's
 * variables as folded so far.
 */
function variableChanges(entries: readonly HistoryEntry[]): (VariableChanges | undefined)[] {
  const now = new Map<string, Map<string, string>>();
  return entries.map((entry) => {
    const vars = now.get(entry.instance) ?? new Map<string, string>();
    now.set(entry.instance, vars);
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
    for (const name of change?.unset ?? []) vars.delete(name);
    for (const [name, value] of Object.entries(change?.set ?? {})) vars.set(name, textOf(value));
    return change;
  });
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
  const db = new Database(limits);
  const position = new Map<string, number>();
  entries.forEach((entry, n) => {
    position.set(entry.stamp, n);
  });
  const at = (stamp: string | undefined) =>
    stamp === undefined ? OPEN : (position.get(stamp) ?? OPEN);

  const born = new Map<string, number>();
  const died = new Map<string, number>();
  /** Every variable change, in order; each one's `until` is set by the next change of it. */
  const changes: { n: number; instance: string; variable: string; until: number }[] = [];
  /** The last change of each instance's variable, by instance and variable. */
  const lastChange = new Map<string, (typeof changes)[number]>();
  const visits = new VisitFold();
  const variables = variableChanges(entries);

  entries.forEach((entry, n) => {
    const { instance } = entry;
    db.add("entry", n, entry.stamp, instance, entry.type);
    visits.add(entry);
    const change = variables[n];
    if (change) {
      const touched = [...Object.keys(change.set ?? {}), ...(change.unset ?? [])];
      for (const variable of touched) {
        const key = `${instance}\u0000${variable}`;
        const previous = lastChange.get(key);
        if (previous) previous.until = n;
        const next = { n, instance, variable, until: OPEN };
        lastChange.set(key, next);
        changes.push(next);
      }
      for (const [variable, value] of Object.entries(change.set ?? {}))
        db.add("value", n, instance, variable, termOf(value));
    }
    switch (entry.type) {
      case "start":
        born.set(instance, n);
        db.add("start", n, instance, entry.process, entry.hash);
        if (entry.parent)
          db.add("child", instance, entry.parent.instance, entry.parent.state, entry.parent.visit);
        break;
      case "end":
        died.set(instance, n);
        db.add("ended", n, instance, entry.status);
        break;
      case "step":
        db.add("step", n, instance, entry.step, entry.event, entry.source);
        for (const [state, visit] of Object.entries(entry.visits))
          db.add("entered", n, instance, state, visit);
        break;
      case "write":
        db.add(
          entry.content === null ? "removed" : "wrote",
          n,
          instance,
          entry.path,
          entry.shared === true,
        );
        break;
      case "request":
        db.add("request", n, instance, entry.state, entry.visit, entry.request.id);
        break;
      case "answer":
        db.add("answered", n, instance, entry.id);
        break;
      case "close":
        db.add("closed", n, instance, entry.id, entry.status);
        break;
      case "agent":
        db.add("agent", n, instance, entry.state, entry.visit);
        break;
    }
  });

  for (const [instance, from] of born) db.add("life", instance, from, died.get(instance) ?? OPEN);
  for (const { n, instance, variable, until } of changes)
    db.add("change", n, instance, variable, until);
  for (const v of visits.visits)
    db.add("visit", v.instance, v.state, v.visit, at(v.from), at(v.to));
  return db;
}

/** The position of the last entry at or before `stamp` (-1: before the first; last when absent). */
export function positionAt(entries: readonly HistoryEntry[], stamp?: string): number {
  if (stamp === undefined) return entries.length - 1;
  let lo = 0;
  let hi = entries.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (entries[mid].stamp <= stamp) lo = mid + 1;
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
function checkQuery(query: NamedHistoryQuery) {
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
  checkQuery(query);
  if (entries.length > limits.maxEntries) throw new HistoryQueryLimitError("TooManyEntries");
  const { maxEntries: _entries, ...run } = limits;
  const stampOf = (n: unknown) => (n === OPEN ? undefined : entries[n as number].stamp);
  try {
    const db = historyFacts(entries, run);
    const rows = namedRows(db, entries, query, stampOf);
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
  entries: readonly HistoryEntry[],
  query: NamedHistoryQuery,
  stampOf: (n: unknown) => string | undefined,
): HistoryQueryRows[keyof HistoryQueryRows] {
  switch (query.name) {
    case "alive": {
      const at = positionAt(entries, query.at);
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
      const at = positionAt(entries, query.at);
      return db
        .query("r($n) <- change($n, {instance}, {variable}, $u), $n <= {at}, $u > {at}", {
          params: { instance: query.instance, variable: query.variable, at },
        })
        .map(([n]) => {
          const set = variableChanges(entries)[n as number]?.set ?? {};
          const stamp = stampOf(n) as string;
          const base = { instance: query.instance, variable: query.variable, stamp };
          return query.variable in set
            ? { ...base, value: structuredClone(set[query.variable]) }
            : { ...base, removed: true as const };
        });
    }
  }
}
