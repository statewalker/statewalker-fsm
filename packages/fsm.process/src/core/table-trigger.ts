// The built-in trigger of a leaf with an events table (definitions/event-tables.ts): a leaf that
// lists its events in the chart and exports no trigger gets this one. It runs in the host engine,
// never in the isolate that runs the process's code (a Worker Loader's), so the CEL evaluator is
// never shipped as source: the trigger reads the same snapshot of its watches as any trigger does,
// and the instance gives it the records of its jobs (which visit requested each, of what kind).
import {
  type CompiledTable,
  chartVariableSchemas,
  compileTable,
  dataKey,
  evaluateTable,
  evaluateWithShared,
  type ProcessBundle,
  type ProcessState,
  parseKey,
  type TableData,
  type TriggerInput,
  type TriggerReask,
  triggerReaskOutcome,
} from "../definitions/index.ts";
import { AGENT_JOB } from "./agent-jobs.ts";
import type { LoadedTrigger } from "./triggers.ts";

/** Who requested a job, and of what kind: what a table's `children` keeps. */
export type JobOrigin = {
  kind: string;
  by: { state: string; visit: number };
  /** The job's input (a spawn's: its process and parameters). */
  input?: Record<string, unknown>;
};

/** Reads a file of the run's shared data (its text), for `shared["<path>"]`. */
export type SharedReader = (path: string) => Promise<string | undefined>;

const compiled = new WeakMap<ProcessBundle, Map<string, CompiledTable | string>>();

/**
 * The compiled table of a leaf of `bundle`, or why it does not compile (the validator reports
 * that before a build, so it shows only for a bundle built otherwise). Compiled once per bundle.
 */
export function bundleTable(
  bundle: ProcessBundle,
  state: ProcessState,
): CompiledTable | string | undefined {
  if (!state.table) return undefined;
  return compiledOf(bundle, state);
}

/**
 * What a leaf without a handler does on entry, compiled: its forms' texts and defaults, its
 * writes, its spawn (event-tables.ts `entry`). A table leaf's table gives it; any other leaf
 * that declares forms, writes or a spawn (a trigger leaf) gets an entry-only compilation, its
 * table empty. Undefined for a leaf that declares none of them.
 */
export function bundleEntry(
  bundle: ProcessBundle,
  state: ProcessState,
): CompiledTable | string | undefined {
  if (state.table) return compiledOf(bundle, state);
  if (!hasEntry(state)) return undefined;
  return compiledOf(bundle, state);
}

/** Whether a leaf declares entry work the engine does without a handler. */
export function hasEntry(state: ProcessState): boolean {
  return (
    Object.keys(state.asks ?? {}).length > 0 || state.spawn !== undefined || !!state.write?.length
  );
}

function compiledOf(bundle: ProcessBundle, state: ProcessState): CompiledTable | string {
  let tables = compiled.get(bundle);
  if (!tables) {
    tables = new Map();
    compiled.set(bundle, tables);
  }
  const known = tables.get(state.key);
  if (known !== undefined) return known;
  const { table, problems } = compileTable({
    state,
    agent: !state.key.startsWith("_") && typeof bundle.prompts[state.key] === "string",
    ...(bundle.manifest.parameters ? { parameters: bundle.manifest.parameters } : {}),
    variables: chartVariableSchemas(bundle.chart),
    ...(bundle.chart.constants ? { constants: bundle.chart.constants } : {}),
  });
  const out =
    table && !problems.length
      ? table
      : `the ${state.table ? "events table" : "entry"} of ${state.key} does not compile: ${problems
          .map((p) => `${p.where}: ${p.message}`)
          .join("; ")}`;
  tables.set(state.key, out);
  return out;
}

/** One evaluation's data for `table`, from a trigger's input. */
export function tableData(
  table: CompiledTable,
  input: TriggerInput,
  jobOf?: (key: string) => JobOrigin | undefined,
  options: { children?: boolean } = {},
): TableData {
  const vars: Record<string, unknown> = {};
  const files: Record<string, string> = {};
  const forms: TableData["forms"] = {};
  const shared: Record<string, string> = {};
  for (const [key, value] of Object.entries(input.values)) {
    let parsed: { kind: string; path: string };
    try {
      parsed = parseKey(key);
    } catch {
      continue;
    }
    if (parsed.kind === "shared" && typeof value === "string") {
      shared[parsed.path.replace(/^\/+/, "")] = value;
      continue;
    }
    if (parsed.kind === "var" && parsed.path.indexOf(".") < 0 && value !== undefined) {
      vars[parsed.path] = value;
    }
  }
  for (const path of table.files) {
    const value = input.values[dataKey("file", path)];
    if (typeof value === "string") files[path] = value;
  }
  for (const id of table.asks) {
    const record = input.values[dataKey("form", id)] as
      | { status?: string; answer?: { value?: unknown; reason?: unknown } }
      | undefined;
    if (!record || typeof record.status !== "string") continue;
    forms[id] = {
      status: record.status,
      value: record.answer?.value ?? {},
      reason: typeof record.answer?.reason === "string" ? record.answer.reason : "",
    };
  }
  const visit = Number(input.state.visit ?? 0);
  const children: TableData["children"] = [];
  if (options.children ?? table.roots.has("children")) {
    for (const { name } of input.lists[dataKey("job", "*")] ?? []) {
      const origin = jobOf?.(name);
      if (!origin || origin.kind === AGENT_JOB) continue;
      if (origin.by.state !== table.state || origin.by.visit !== visit) continue;
      const view = input.values[dataKey("job", name)] as
        | { status?: string; outcome?: unknown; error?: string }
        | undefined;
      if (!view) continue;
      const outcome = view.outcome as { event?: unknown } | undefined;
      const parameters = origin.input?.parameters;
      children.push({
        key: name,
        status: view.status ?? "pending",
        end: typeof outcome?.event === "string" ? outcome.event : "",
        ...(typeof origin.input?.process === "string" ? { process: origin.input.process } : {}),
        ...(parameters && typeof parameters === "object" ? { parameters } : {}),
        ...(view.outcome !== undefined ? { outcome: view.outcome } : {}),
        ...(view.error !== undefined ? { error: view.error } : {}),
      });
    }
  }
  return {
    vars,
    files,
    forms,
    children,
    shared,
    state: {
      visit,
      enteredAt: Number(input.state.enteredAt ?? 0),
      key: String(input.state.key ?? table.state),
      ...(typeof input.state.reason === "string" ? { reason: input.state.reason } : {}),
    },
  };
}

/**
 * The built-in trigger of a leaf with a table: an observation over the table's watches that
 * proposes what {@link evaluateTable} gives. An agent state with nothing holding and no rounds
 * fails: the evaluation throws, and the engine fails the visit with the reason.
 */
export function tableTrigger(
  table: CompiledTable | string,
  jobOf?: (key: string) => JobOrigin | undefined,
  readShared?: SharedReader,
): LoadedTrigger {
  if (typeof table === "string") {
    return {
      watch: [],
      kind: "observe",
      problem: table,
      evaluate: () => Promise.reject(new Error(table)),
    };
  }
  return {
    watch: table.watch,
    kind: "observe",
    evaluate: async (input) => {
      const data = tableData(table, input, jobOf);
      const outcome = table.roots.has("shared")
        ? await evaluateWithShared(
            data,
            (path) => readShared?.(path) ?? undefined,
            (d) => evaluateTable(table, d),
          )
        : evaluateTable(table, data);
      if (outcome.failure) throw new Error(`no event of the table holds: ${outcome.failure}`);
      return { ...(outcome.proposal ? { proposal: outcome.proposal } : {}), wakes: [] };
    },
  };
}

/**
 * What a table leaf's entry reads (its forms' texts, its spawn, its writes): every variable, its
 * declared files, its forms and its jobs. Shared files are read as the expressions name them.
 */
export function entryWatch(table: CompiledTable): string[] {
  return [
    dataKey("var", "*"),
    dataKey("job", "*"),
    ...table.asks.map((id) => dataKey("form", id)),
    ...table.files.map((path) => dataKey("file", path)),
  ];
}

/**
 * A trigger form leaf's trigger with its re-ask (event-tables.ts `triggerReaskOf`): it also
 * watches the leaf's forms and the counter, and adds what {@link triggerReaskOutcome} gives to
 * the trigger's own result. A trigger that failed to load stays as it is.
 */
export function withTriggerReask(trigger: LoadedTrigger, reask: TriggerReask): LoadedTrigger {
  if (trigger.problem) return trigger;
  const extra = [...reask.forms.map((id) => dataKey("form", id)), dataKey("var", reask.counter)];
  const watch = [...trigger.watch];
  for (const key of extra) if (!watch.includes(key)) watch.push(key);
  return {
    watch,
    kind: trigger.kind,
    evaluate: async (input) => {
      const result = await trigger.evaluate(input);
      if (input.init) return result;
      const statuses: Record<string, string | undefined> = {};
      for (const id of reask.forms) {
        const record = input.values[dataKey("form", id)] as { status?: unknown } | undefined;
        statuses[id] = typeof record?.status === "string" ? record.status : undefined;
      }
      const counter = Number(input.values[dataKey("var", reask.counter)] ?? 0) || 0;
      const proposal = triggerReaskOutcome(reask, result.proposal, statuses, counter);
      const { proposal: _, ...rest } = result;
      return { ...rest, ...(proposal ? { proposal } : {}) };
    },
  };
}
