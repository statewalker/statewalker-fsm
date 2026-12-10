// PROTOTYPE (#687, triggers). The author API of triggers, and the one function that evaluates a
// trigger over a view (run by the engine locally, or by the shim of a Worker Loader isolate).
//
// Observation trigger: a pure function of the current data; returns an event or nothing.
//   observe((d) => ...)                       tracked: async reads, the engine records what was read
//   observe({ watch: [...] }, (d) => ...)     declared: sync reads over a snapshot of the watches;
//                                             a read outside them throws
// Subscription trigger: declares what it watches and keeps a cursor (what it has seen); emits on a
// difference between the current data and the cursor, so a change made while the run was unloaded
// is seen on the first evaluation after a reload.
//   subscribe({ watch: [...] }, { init(d) => seen, on(d, seen) => { event?, seen } })
// The clock is data: `d.reached(t)` is `now >= t`, and records `t` as a wake-up time.
import { covered, type DataKey, folderPattern } from "./keys.ts";
import type { Entry } from "./run-data.ts";

export type Proposal = { event: string; facts?: Record<string, unknown> };
type Emit = string | Proposal | undefined | null | void;

export interface DataViewSync {
  get(key: DataKey): unknown;
  list(folder: DataKey): Entry[];
  now(): number;
  reached(time: number | undefined): boolean;
}
export interface DataViewAsync {
  get(key: DataKey): Promise<unknown>;
  list(folder: DataKey): Promise<Entry[]>;
  now(): number;
  reached(time: number | undefined): boolean;
}

export type TriggerDef =
  | { kind: "observe"; watch?: undefined; fn: (d: DataViewAsync) => Emit | Promise<Emit> }
  | { kind: "observe"; watch: DataKey[]; fn: (d: DataViewSync) => Emit }
  | {
      kind: "subscribe";
      watch: DataKey[];
      init(d: DataViewSync): unknown;
      on(d: DataViewSync, seen: unknown): { event?: Emit; seen: unknown };
    };

export function observe(fn: (d: DataViewAsync) => Emit | Promise<Emit>): TriggerDef;
export function observe(options: { watch: DataKey[] }, fn: (d: DataViewSync) => Emit): TriggerDef;
export function observe(a: unknown, b?: unknown): TriggerDef {
  if (typeof a === "function") return { kind: "observe", fn: a as never };
  return { kind: "observe", watch: (a as { watch: DataKey[] }).watch, fn: b as never };
}

export function subscribe(
  options: { watch: DataKey[] },
  handlers: {
    init(d: DataViewSync): unknown;
    on(d: DataViewSync, seen: unknown): { event?: Emit; seen: unknown };
  },
): TriggerDef {
  return { kind: "subscribe", watch: options.watch, ...handlers };
}

/** Files appearing in (`added`) or disappearing from (`removed`) a folder, one event per change. */
export function watchFolder(folder: string, events: { added?: string; removed?: string }) {
  const key = `file:${folder}`;
  const current = (d: DataViewSync) =>
    Object.fromEntries(d.list(key).map((e) => [e.name, e.version])) as Record<string, string>;
  return subscribe(
    { watch: [folderPattern(key)] },
    {
      init: current,
      on(d, seenValue) {
        const seen = seenValue as Record<string, string>;
        const now = current(d);
        if (events.added) {
          const name = Object.keys(now).find((n) => !(n in seen));
          if (name) {
            const facts = { name, path: `${folder}/${name}` };
            return { event: { event: events.added, facts }, seen: { ...seen, [name]: now[name] } };
          }
        }
        if (events.removed) {
          const name = Object.keys(seen).find((n) => !(n in now));
          if (name) {
            const { [name]: _, ...rest } = seen;
            const facts = { name, path: `${folder}/${name}` };
            return { event: { event: events.removed, facts }, seen: rest };
          }
        }
        return { seen };
      },
    },
  );
}

// Timers are observations of the clock.
const toTime = (v: unknown) =>
  typeof v === "number" ? v : typeof v === "string" && !Number.isNaN(Date.parse(v)) ? Date.parse(v) : undefined;

/** `after: { "<duration>": event }` and a leaf's `timeout` (event `timedOut`). */
export const after = (ms: number, event: string) =>
  observe({ watch: ["state:enteredAt", "clock"] }, (d) =>
    d.reached((d.get("state:enteredAt") as number) + ms) ? event : undefined,
  );
/** `at: { "<variable path>": event }`: follows the variable, so changing it re-arms the timer. */
export const at = (path: string, event: string) =>
  observe({ watch: [`var:${path}`, "clock"] }, (d) => {
    const time = toTime(d.get(`var:${path}`));
    return time !== undefined && d.reached(time) ? event : undefined;
  });

// --- Evaluation ---------------------------------------------------------------------------------

export type Snapshot = { values: Record<DataKey, unknown>; lists: Record<DataKey, Entry[]> };
export type Reader = { get(key: DataKey): Promise<unknown>; list(folder: DataKey): Promise<Entry[]> };
export type EvalInput = {
  now: number;
  state: Record<string, unknown>;
  /** Declared triggers: the snapshot of their watches. */
  snapshot?: Snapshot;
  /** Tracked triggers: how to read (across RPC in a Worker Loader isolate). */
  reader?: Reader;
  /** A subscription: its cursor, or `init` when it is armed. */
  seen?: unknown;
  init?: boolean;
};
export type EvalResult = {
  event?: Proposal;
  seen?: unknown;
  /** What the evaluation read (tracked) or declared: its deps. */
  deps: DataKey[];
  /** Times at which its answer may change. */
  wakes: number[];
};

const toProposal = (e: Emit): Proposal | undefined =>
  !e ? undefined : typeof e === "string" ? { event: e } : e;

export async function evaluateTrigger(def: TriggerDef, input: EvalInput): Promise<EvalResult> {
  const wakes: number[] = [];
  const reads = new Set<DataKey>();
  const clock = {
    now: () => {
      reads.add("clock");
      return input.now;
    },
    reached: (time: number | undefined) => {
      reads.add("clock");
      if (time === undefined || Number.isNaN(time)) return false;
      if (input.now >= time) return true;
      wakes.push(time);
      return false;
    },
  };
  if (def.watch) {
    const watch = def.watch;
    const snapshot = input.snapshot ?? { values: {}, lists: {} };
    const check = (k: DataKey) => {
      if (!covered(k, watch)) throw new Error(`read of ${k} outside the declared watches`);
    };
    const view: DataViewSync = {
      get(k) {
        if (k.startsWith("state:")) return input.state[k.slice(6)];
        check(k);
        if (k in snapshot.values) return snapshot.values[k];
        // A deeper path of a declared variable.
        const base = Object.keys(snapshot.values).find((w) => k.startsWith(`${w}.`));
        if (!base) return undefined;
        let value: unknown = snapshot.values[base];
        for (const part of k.slice(base.length + 1).split(".")) {
          if (typeof value !== "object" || value === null) return undefined;
          value = (value as Record<string, unknown>)[part];
        }
        return value;
      },
      list(folder) {
        const p = folderPattern(folder);
        check(p);
        return snapshot.lists[p] ?? [];
      },
      ...clock,
    };
    if (!watch.includes("clock")) {
      view.now = view.reached = () => {
        throw new Error("read of the clock outside the declared watches");
      };
    }
    if (def.kind === "subscribe") {
      if (input.init) return { seen: def.init(view), deps: watch, wakes };
      const r = def.on(view, input.seen);
      return { event: toProposal(r.event), seen: r.seen, deps: watch, wakes };
    }
    return { event: toProposal(def.fn(view)), deps: watch, wakes };
  }
  const reader = input.reader as Reader;
  const view: DataViewAsync = {
    get(k) {
      if (k.startsWith("state:")) return Promise.resolve(input.state[k.slice(6)]);
      reads.add(k);
      return reader.get(k);
    },
    list(folder) {
      reads.add(folderPattern(folder));
      return reader.list(folder);
    },
    ...clock,
  };
  const event = toProposal(await (def.fn as (d: DataViewAsync) => Emit | Promise<Emit>)(view));
  return { event, deps: [...reads], wakes };
}
