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
  /** The value at a key (`var:order`, `file:/a.txt`, `form:ok`, `child:root.1`). */
  read(key: DataKey): Promise<unknown>;
  /** A folder's entries (`file:/inbox`), or a kind's keys (`child:`). */
  list(folder: DataKey): Promise<ListEntry[]>;
};

/** The input of one evaluation: a snapshot of the watches, read now. */
export async function triggerInput(
  watch: readonly DataKey[],
  data: TriggerData,
  base: Pick<TriggerInput, "now" | "state" | "seen" | "init">,
): Promise<TriggerInput> {
  const plan = snapshotPlan(watch);
  const values: TriggerInput["values"] = {};
  const lists: TriggerInput["lists"] = {};
  for (const key of plan.keys) values[key] = await data.read(key);
  for (const folder of plan.folders) lists[folderPattern(folder)] = await data.list(folder);
  for (const kind of plan.kinds) {
    const entries = await data.list(dataKey(kind as DataKind));
    lists[folderPattern(dataKey(kind as DataKind))] = entries;
    for (const e of entries) {
      const key = dataKey(kind as DataKind, e.name);
      values[key] = await data.read(key);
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
/** The key of a recorded job of the instance. */
export const jobKey = (key: string) => dataKey("job", key);
