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
// The snapshot holds the records of the active visits, in the order they were first recorded. A
// history `cleanup` entry carries one record, whole, each time it is recorded, changed or done.

import { BUILT_IN_CLEANUPS } from "../definitions/index.ts";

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
  };
}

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

/** The cleanups of a visit not done yet, newest first: the order they run in. */
export const pendingCleanups = (records: CleanupRecord[], state: string, visit: number) =>
  records.filter((r) => r.state === state && r.visit === visit && !r.done).reverse();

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
    (v.done !== undefined && v.done !== true)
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
