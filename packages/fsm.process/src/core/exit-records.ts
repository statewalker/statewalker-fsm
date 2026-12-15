// The stored exit records (statewalker-root#695): the one owner of their shape. An instance
// snapshot and its history entries hold them.
//
// A cleanup record: a cleanup a visit recorded with `ctx.onExit(key, kind, params)`, run by the
// engine when the visit's state exits, newest first; `done` once it ran, so a run reloaded in the
// middle of an exit runs only the cleanups not done yet:
//
//   { "state": "Work", "visit": 2, "key": "tmp", "kind": "removeFolder", "params": { "path": "tmp" } }
//   { "state": "Work", "visit": 2, "key": "lock", "kind": "unlock", "params": {}, "done": true }
//
// A cleanup that throws is not done: it stays pending and is retried after the next step, on the
// next load and, at the latest, when its instance ends, `MAX_CLEANUP_ATTEMPTS` times in all
// (`attempts` counts the failed ones, `error` is the last error). After the last one it is
// `failed`: it stays in the snapshot, visible, and never runs again.
//
//   { "state": "Work", "visit": 2, "key": "lock", "kind": "unlock", "params": {}, "attempts": 3,
//     "error": "the lock server is down", "failed": true }
//
// The snapshot holds the records of the active visits, in the order they were first recorded, and
// those of exited visits not done yet (pending a retry, or failed). A history `cleanup` entry
// carries one record, whole, each time it is recorded, changed, tried or done.

/** How many times a cleanup is tried before it is `failed`. */
export const MAX_CLEANUP_ATTEMPTS = 3;

import { BUILT_IN_CLEANUPS } from "../definitions/index.ts";
import type { Actor } from "./ports.ts";

export { BUILT_IN_CLEANUPS };

export type CleanupRecord = {
  state: string;
  visit: number;
  /** Unique within the visit: recording the same key again replaces the record. */
  key: string;
  /** A built-in kind (definitions' cleanup-kinds.ts) or a process's `cleanups[kind]`. */
  kind: string;
  params: Record<string, unknown>;
  /** Set once it ran: it never runs again. */
  done?: true;
  /** The failed attempts so far (absent: none). */
  attempts?: number;
  /** The last attempt's error. */
  error?: string;
  /** Set after the last failed attempt: it never runs again, and stays visible. */
  failed?: true;
};

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/**
 * A new record of the visit's cleanup; throws when the key or the kind is not a non-empty string,
 * or the params are not a plain object of JSON values.
 */
export function newCleanup(
  state: string,
  visit: number,
  key: unknown,
  kind: unknown,
  params: unknown = {},
): CleanupRecord {
  if (typeof key !== "string" || !key) throw new Error("a cleanup's key is a non-empty string");
  if (typeof kind !== "string" || !kind) throw new Error("a cleanup's kind is a non-empty string");
  if (!isPlainObject(params)) throw new Error(`the params of the cleanup ${key} are not an object`);
  let copy: Record<string, unknown>;
  try {
    copy = JSON.parse(JSON.stringify(params)) as Record<string, unknown>;
  } catch {
    throw new Error(`the params of the cleanup ${key} are not JSON`);
  }
  return { state, visit, key, kind, params: copy };
}

/** A copy of a record, with only its own fields, in their order. */
export function copyCleanup(record: CleanupRecord): CleanupRecord {
  return {
    state: record.state,
    visit: record.visit,
    key: record.key,
    kind: record.kind,
    params: structuredClone(record.params),
    ...(record.done ? { done: true as const } : {}),
    ...(record.attempts ? { attempts: record.attempts } : {}),
    ...(record.error !== undefined ? { error: record.error } : {}),
    ...(record.failed ? { failed: true as const } : {}),
  };
}

/** Whether a cleanup will not run again: done, or failed. */
export const isSettled = (record: CleanupRecord) => !!(record.done || record.failed);

/** The record after a failed attempt: still pending, or `failed` after the last one. */
export function failedAttempt(record: CleanupRecord, error: string): CleanupRecord {
  const attempts = (record.attempts ?? 0) + 1;
  return {
    ...copyCleanup(record),
    attempts,
    error,
    ...(attempts >= MAX_CLEANUP_ATTEMPTS ? { failed: true as const } : {}),
  };
}

/**
 * The records an instance keeps: those of its active visits (`isActive`), and those of exited
 * visits not done (pending a retry, or failed).
 */
export const keptCleanups = (
  records: CleanupRecord[],
  isActive: (state: string, visit: number) => boolean,
) => records.filter((r) => !r.done || isActive(r.state, r.visit));

/** Whether two records are the same, `done` included. */
export const sameCleanup = (a: CleanupRecord, b: CleanupRecord) =>
  JSON.stringify(copyCleanup(a)) === JSON.stringify(copyCleanup(b));

/** Whether a record is the cleanup of `key` in the visit of `state`. */
export const isCleanupOf = (record: CleanupRecord, state: string, visit: number, key: string) =>
  record.state === state && record.visit === visit && record.key === key;

/**
 * Puts `record` into `records`, in place: in place of the record of its key in its visit, or
 * last. Returns whether anything changed.
 */
export function putCleanup(records: CleanupRecord[], record: CleanupRecord): boolean {
  const i = records.findIndex((r) => isCleanupOf(r, record.state, record.visit, record.key));
  if (i < 0) {
    records.push(copyCleanup(record));
    return true;
  }
  if (sameCleanup(records[i], record)) return false;
  records[i] = copyCleanup(record);
  return true;
}

/** The cleanups of a visit still to run, newest first: the order they run in. */
export const pendingCleanups = (records: CleanupRecord[], state: string, visit: number) =>
  records.filter((r) => r.state === state && r.visit === visit && !isSettled(r)).reverse();

/** Records as a snapshot holds them: copies, or undefined when there is none. */
export function storedCleanups(records: Iterable<CleanupRecord>): CleanupRecord[] | undefined {
  const out = [...records].map(copyCleanup);
  return out.length ? out : undefined;
}

/** One record read from a snapshot or an entry, checked; a malformed one is an error. */
export function readCleanup(value: unknown): CleanupRecord {
  const v = value as Partial<CleanupRecord>;
  if (
    typeof v?.state !== "string" ||
    typeof v.visit !== "number" ||
    typeof v.key !== "string" ||
    typeof v.kind !== "string" ||
    !isPlainObject(v.params) ||
    (v.done !== undefined && v.done !== true) ||
    (v.attempts !== undefined && (!Number.isInteger(v.attempts) || v.attempts < 0)) ||
    (v.error !== undefined && typeof v.error !== "string") ||
    (v.failed !== undefined && v.failed !== true)
  ) {
    throw new Error(`not a cleanup record: ${JSON.stringify(value)}`);
  }
  return copyCleanup(v as CleanupRecord);
}

/** Records read from a snapshot, checked; a malformed one is an error. */
export function readCleanups(value: unknown): CleanupRecord[] {
  if (value === undefined) return [];
  if (!Array.isArray(value)) throw new Error("cleanup records are not a list");
  return value.map(readCleanup);
}

// A transition record: a commit in progress, stored before its first exit when an exit has work
// (an exit handler, or cleanups to run), so a run stopped in the middle of an exit finishes it on
// reload before anything else. `ops` are the exits and entries the event makes, in order; `done`
// counts the exits done (the active path is `from` without as many states, from the leaf up). An
// unwinding (a cancel the chart does not handle, a terminate) exits every active state and has
// `end`, how the instance ends after it (`cancelled` or `terminated`); a commit has no `end`.
//
//   { "event": "done", "source": "trigger", "from": ["P", "Outer", "Work"],
//     "ops": [{ "op": "exit", "state": "Work" }, { "op": "exit", "state": "Outer" },
//             { "op": "enter", "state": "After" }], "done": 1 }
//
// The snapshot holds it as `transition`; a history `transition` entry carries it, whole, when the
// commit begins and after each exit; the step (or the end) that finishes it clears it.
//
// A debugger's move (`run.control.move`) is stored the same way, with `source: "moved"` and the
// event "": its ops exit the states it leaves and enter those of its target, which is `from`
// without its exits, then its entries (`moveTarget`). A reload finishes it at that target.
//
//   { "event": "", "source": "moved", "actor": { "kind": "user", "id": "alice" },
//     "from": ["P", "Work"], "ops": [{ "op": "exit", "state": "Work" },
//             { "op": "enter", "state": "After" }], "done": 0 }

/** How a commit's step was proposed (as the step entry records it). */
export type TransitionSource = "start" | "trigger" | "check" | "forced" | "timer" | "moved";

export type TransitionOp = { op: "exit" | "enter"; state: string };

export type TransitionRecord = {
  event: string;
  source: TransitionSource;
  facts?: Record<string, unknown>;
  actor?: Actor;
  /** The active path before the transition. */
  from: string[];
  ops: TransitionOp[];
  /** The exits done so far. */
  done: number;
  /** An unwinding's end: how the instance ends once every active state exited. */
  end?: "cancelled" | "terminated";
};

const SOURCES: TransitionSource[] = ["start", "trigger", "check", "forced", "timer", "moved"];
const ENDS = ["cancelled", "terminated"];

/** A copy of a transition record, with only its own fields, in their order. */
export function copyTransition(t: TransitionRecord): TransitionRecord {
  return {
    event: t.event,
    source: t.source,
    ...(t.facts ? { facts: structuredClone(t.facts) } : {}),
    ...(t.actor ? { actor: structuredClone(t.actor) } : {}),
    from: [...t.from],
    ops: t.ops.map((o) => ({ op: o.op, state: o.state })),
    done: t.done,
    ...(t.end ? { end: t.end } : {}),
  };
}

/** The exits of a transition, in order. */
export const exitsOf = (t: TransitionRecord): string[] =>
  t.ops.filter((o) => o.op === "exit").map((o) => o.state);

/**
 * Whether a transition is a debugger's move (statewalker-fsm#151): the active path jumps to its
 * target without an event. Its ops exit the states left, leaf first, then enter the target's
 * states below the path both share, outermost first.
 */
export const isMove = (t: TransitionRecord) => t.source === "moved";

/** A move's target path: the states it keeps, then the states it enters. */
export const moveTarget = (t: TransitionRecord): string[] => [
  ...t.from.slice(0, t.from.length - exitsOf(t).length),
  ...t.ops.filter((o) => o.op === "enter").map((o) => o.state),
];

/** The active path while a transition is under way: `from` without the states exited so far. */
export const pathOf = (t: TransitionRecord): string[] =>
  t.from.slice(0, Math.max(0, t.from.length - t.done));

/** A transition record read from a snapshot or an entry, checked; a malformed one is an error. */
export function readTransition(value: unknown): TransitionRecord {
  const t = value as Partial<TransitionRecord>;
  const strings = (a: unknown) => Array.isArray(a) && a.every((x) => typeof x === "string");
  if (
    typeof t?.event !== "string" ||
    !SOURCES.includes(t.source as TransitionSource) ||
    (t.facts !== undefined && !isPlainObject(t.facts)) ||
    (t.actor !== undefined && !isPlainObject(t.actor)) ||
    !strings(t.from) ||
    !Array.isArray(t.ops) ||
    !t.ops.every((o) => (o?.op === "exit" || o?.op === "enter") && typeof o.state === "string") ||
    typeof t.done !== "number" ||
    !Number.isInteger(t.done) ||
    t.done < 0 ||
    t.done > exitsOf(t as TransitionRecord).length ||
    (t.end !== undefined && !ENDS.includes(t.end))
  ) {
    throw new Error(`not a transition record: ${JSON.stringify(value)}`);
  }
  return copyTransition(t as TransitionRecord);
}
