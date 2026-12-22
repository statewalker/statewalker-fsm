// The dependents record (statewalker-fsm#493): the alternatives restarted from this object's run
// into other objects that still read its history lazily (Restart from here across objects
// fetches shallowly, ADR 2026-12-21). A stored format: this module alone reads and writes it.
//
// It lives in the original's object (its SQLite run store), outside the run folder (the run's
// repository): one small JSON file per alternative, so an add and a remove each touch a file of
// their own and never read-modify-write a shared list.
//
//   /object/dependents/<alt>.json   {"version": 1, "alternative": "<alt>", "at": <ms>}
//
// `at` is when the alternative's restart began (renewed by a begin again).
import { isRunId, type RunFiles, utf8Text } from "../core/index.ts";

/** The version of an entry this code writes and reads. */
export const DEPENDENTS_VERSION = 1;

const FOLDER = "/object/dependents";
const SUFFIX = ".json";
const pathOf = (alternative: string) => `${FOLDER}/${alternative}${SUFFIX}`;

/** One incomplete alternative of the object's run. */
export type Dependent = { alternative: string; at: number };

export function encodeDependent(dependent: Dependent): Uint8Array {
  return new TextEncoder().encode(
    JSON.stringify({
      version: DEPENDENTS_VERSION,
      alternative: dependent.alternative,
      at: dependent.at,
    }),
  );
}

export function decodeDependent(bytes: Uint8Array | string): Dependent {
  const text = typeof bytes === "string" ? bytes : new TextDecoder().decode(bytes);
  const value = JSON.parse(text) as { version?: unknown; alternative?: unknown; at?: unknown };
  if (value?.version !== DEPENDENTS_VERSION) {
    throw new RangeError(`a dependents entry of version ${String(value?.version)}`);
  }
  if (typeof value.alternative !== "string" || !isRunId(value.alternative)) {
    throw new RangeError("a dependents entry names no run");
  }
  if (typeof value.at !== "number" || !Number.isFinite(value.at)) {
    throw new RangeError("a dependents entry has no time");
  }
  return { alternative: value.alternative, at: value.at };
}

/** The record's reader and writer over the object's files. */
export type DependentsRecord = {
  /** Adds `alternative` (begun at `at`), or renews its time. */
  add(alternative: string, at: number): Promise<void>;
  /** Removes `alternative`; nothing to do when it is not there. */
  remove(alternative: string): Promise<void>;
  /** The incomplete alternatives, by name. */
  list(): Promise<Dependent[]>;
};

export function dependentsRecord(files: RunFiles): DependentsRecord {
  const checked = (alternative: string) => {
    if (!isRunId(alternative)) throw new RangeError(`"${alternative}" is not a run id`);
    return pathOf(alternative);
  };
  return {
    async add(alternative, at) {
      await files.write(checked(alternative), [encodeDependent({ alternative, at })]);
    },
    async remove(alternative) {
      const path = checked(alternative);
      if (await files.exists(path)) await files.remove(path);
    },
    async list() {
      const out: Dependent[] = [];
      if (!(await files.exists(FOLDER))) return out;
      for await (const entry of files.list(FOLDER)) {
        if (entry.kind !== "file" || !entry.name.endsWith(SUFFIX)) continue;
        out.push(decodeDependent(await utf8Text(files.read(entry.path))));
      }
      return out.sort((a, b) => (a.alternative < b.alternative ? -1 : 1));
    },
  };
}
