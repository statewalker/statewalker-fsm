// The engine's side of triggers (statewalker-root#693): a bundle's trigger exports as the engine
// runs them, and the input of one evaluation, read from the instance's data. The author API and
// the evaluator are definitions/trigger-api.ts's; the stored records are trigger-records.ts's.
import {
  type DataKey,
  type DataKind,
  dataKey,
  evaluateTrigger,
  folderPattern,
  isTriggerDecl,
  type ListEntry,
  snapshotPlan,
  type TriggerInput,
  type TriggerResult,
} from "../definitions/index.ts";

/**
 * A trigger as the engine runs it: its watches, and its evaluation, in the engine's isolate or in
 * another one (a Worker Loader's). `problem` says why an export is not a trigger; evaluating it
 * then rejects.
 */
export type LoadedTrigger = {
  readonly watch: readonly DataKey[];
  readonly kind: "observe" | "subscribe";
  readonly problem?: string;
  evaluate(input: TriggerInput): Promise<TriggerResult>;
};

/** The triggers of a module whose code runs in this isolate: its `triggers/` exports. */
export function localTriggers(exports: Record<string, unknown>): Record<string, LoadedTrigger> {
  const out: Record<string, LoadedTrigger> = {};
  for (const [name, value] of Object.entries(exports)) {
    if (isTriggerDecl(value)) {
      out[name] = {
        watch: [...value.watch],
        kind: "observe" in value ? "observe" : "subscribe",
        evaluate: async (input) => evaluateTrigger(value, input),
      };
    } else out[name] = invalidTrigger(name);
  }
  return out;
}

/** An export of `triggers/` that is not a trigger declaration. */
export function invalidTrigger(name: string): LoadedTrigger {
  const problem = `"${name}" is not a trigger declaration: export observe({ watch }, fn) or subscribe({ watch }, { init, on })`;
  return {
    watch: [],
    kind: "observe",
    problem,
    evaluate: () => Promise.reject(new Error(problem)),
  };
}

/** Where an evaluation reads the instance's data. */
export type TriggerData = {
  /**
   * The value at a key (`var:order`, `file:/a.txt`, `form:ok`, `child:root.1`): the value itself
   * when it is in memory, a promise when it is read from a store.
   */
  read(key: DataKey): unknown | Promise<unknown>;
  /** A folder's entries (`file:/inbox`), or a kind's keys (`child:`). */
  list(folder: DataKey): Promise<ListEntry[]>;
  /**
   * The keys of a kind that only grows (`child`: children are never removed), in a fixed order,
   * or undefined for any other kind. A {@link TriggerSnapshot} then lists only the new ones.
   */
  appendOnly?(kind: DataKind): readonly string[] | undefined;
};

/**
 * What one visit's evaluations keep from one to the next (statewalker-fsm#217): the input's
 * values and listings, where a kind that only grows (`child:*`) is read only for its new keys and
 * the keys that changed since. A join over thousands of children then reads one child per change,
 * not every child on every evaluation. Other watches are read afresh each time.
 */
export class TriggerSnapshot {
  readonly values: TriggerInput["values"] = {};
  readonly lists: TriggerInput["lists"] = {};
  private readonly dirty = new Set<DataKey>();
  /** The keys of each kind read afresh last time (not append-only): replaced on each read. */
  private readonly fresh = new Map<string, DataKey[]>();

  /** Forgets the keys of a kind read afresh, before it is read again: a key gone stays gone. */
  replace(kind: string, keys: DataKey[]): void {
    for (const key of this.fresh.get(kind) ?? []) delete this.values[key];
    this.fresh.set(kind, keys);
  }

  /** Tells the snapshot which keys' data changed: they are read again on the next evaluation. */
  changed(keys: readonly DataKey[]): void {
    for (const key of keys) if (key in this.values) this.dirty.add(key);
  }

  /** Brings a kind that only grows up to date; false when `data` does not keep it that way. */
  async refresh(kind: DataKind, data: TriggerData): Promise<boolean> {
    const names = data.appendOnly?.(kind);
    if (!names) return false;
    const pattern = folderPattern(dataKey(kind));
    const entries = this.lists[pattern] ?? [];
    this.lists[pattern] = entries;
    for (let i = entries.length; i < names.length; i++) {
      entries.push({ name: names[i] });
      const key = dataKey(kind, names[i]);
      this.dirty.add(key);
    }
    const prefix = `${kind}:`;
    for (const key of [...this.dirty]) {
      if (!key.startsWith(prefix)) continue;
      // Taken out first: a change while it is read marks it again.
      this.dirty.delete(key);
      const value = data.read(key);
      this.values[key] = value instanceof Promise ? await value : value;
    }
    return true;
  }
}

/** The input of one evaluation: a snapshot of the watches, read now. */
export async function triggerInput(
  watch: readonly DataKey[],
  data: TriggerData,
  base: Pick<TriggerInput, "now" | "state" | "seen" | "init">,
  snapshot?: TriggerSnapshot,
): Promise<TriggerInput> {
  const plan = snapshotPlan(watch);
  const values: TriggerInput["values"] = snapshot?.values ?? {};
  const lists: TriggerInput["lists"] = snapshot?.lists ?? {};
  for (const key of plan.keys) {
    const value = data.read(key);
    values[key] = value instanceof Promise ? await value : value;
  }
  for (const folder of plan.folders) lists[folderPattern(folder)] = await data.list(folder);
  for (const kind of plan.kinds) {
    if (snapshot && (await snapshot.refresh(kind as DataKind, data))) continue;
    const entries = await data.list(dataKey(kind as DataKind));
    lists[folderPattern(dataKey(kind as DataKind))] = entries;
    const keys = entries.map((e) => dataKey(kind as DataKind, e.name));
    snapshot?.replace(kind, keys);
    for (const key of keys) {
      const value = data.read(key);
      // Awaited only when it is read from a store: in-memory values cost no turn each.
      values[key] = value instanceof Promise ? await value : value;
    }
  }
  return {
    ...base,
    values,
    lists,
  };
}

/** The key of a file of the instance's own data (`draft.md` → `file:/draft.md`). */
export const fileKey = (path: string) => dataKey("file", path);
/** The key of a file of the run's shared data. */
export const sharedKey = (path: string) => dataKey("shared", path);
/** The key of a variable. */
export const varKey = (name: string) => dataKey("var", name);
/** The key of a record of the visit's state data. */
export const formKey = (key: string) => dataKey("form", key);
/** The key of a child instance. */
export const childKey = (instance: string) => dataKey("child", instance);
/** The key of the summary of a state's children (core/children-summary.ts). */
export const childrenKey = (state: string) => dataKey("children", state);
/** The key of a recorded job of the instance. */
export const jobKey = (key: string) => dataKey("job", key);
