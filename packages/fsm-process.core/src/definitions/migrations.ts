// Migration steps (statewalker-root#663): how a process folder says what moves a running run from
// one of its versions to the next. Read and written only here. A step is data the engine and the
// build read without running code, and optionally a pure function over the instance's data:
//
//   <Name>/migrations/<from>-<to>.json   { "from": 1, "to": 2, "states": { "Fill": "Enter" } }
//   <Name>/migrations/<from>-<to>.ts     export const migrate: Migrate = (input, ctx) => ({ … })
//
// The build checks the steps (rule M1), copies them into the bundle's manifest (`migrations`)
// and bundles each step's `migrate` into the process module's `migrations` export, keyed by the
// step's id (`<from>-<to>`). A process without steps has neither: its hash is unchanged.
import { SOURCE_FOLDERS } from "./source-layout.ts";
import type { ProcessState } from "./types.ts";

/** A step of a process's migrations, as `migrations/<from>-<to>.json` holds it. */
export type MigrationStep = {
  /** The process version a run is in before the step. */
  from: number;
  /** The version after it: greater than `from`. */
  to: number;
  /**
   * State renames, old key to new key: applied to the active path, the visit counters and every
   * record of a visit (forms, views, triggers, jobs, cleanups, outputs).
   */
  states?: Record<string, string>;
};

/** A step as the bundle's manifest keeps it: with `code` when it has a `migrate` function. */
export type BundledMigrationStep = MigrationStep & { code?: true };

/** What a step's `migrate` is given: the instance's data after the step's renames. */
export type MigrateInput = {
  /** The instance's active path, after the renames. */
  path: string[];
  variables: Record<string, unknown>;
  /** The paths of the instance's data files. */
  files: string[];
};

/**
 * What a step's `migrate` returns: the instance's new variables (all of them), a new active path
 * (checked against the new chart), and file writes (`null` removes a file). Absent: unchanged.
 */
export type MigrateResult = {
  variables?: Record<string, unknown>;
  path?: string[];
  files?: Record<string, string | null>;
};

/** What a step's `migrate` may read. Deterministic: the time is the migration's, fixed. */
export type MigrateContext = {
  readonly from: number;
  readonly to: number;
  /** The run, and the instance path (`root` for the root instance). */
  readonly run: string;
  readonly instance: string;
  /** Milliseconds since the epoch: the time of the migration (never `Date.now()`). */
  readonly now: number;
  /** A file of the instance's data, as it is before this step (and earlier steps' writes). */
  readFile(path: string): Promise<string | undefined>;
};

/** A step's data change: pure, deterministic, run in the dry run and again when applied. */
export type Migrate = (
  input: MigrateInput,
  ctx: MigrateContext,
) => MigrateResult | Promise<MigrateResult>;

/** The folder of a process folder that holds its migration steps. */
export const MIGRATIONS_FOLDER = SOURCE_FOLDERS.migrations;

const STEP_FILE = /^migrations\/([1-9]\d*)-([1-9]\d*)\.(json|ts)$/;

/** A step's id: `<from>-<to>`, its files' name. */
export const stepId = (step: { from: number; to: number }) => `${step.from}-${step.to}`;

/** The step a file of a process folder belongs to, and which of its files it is. */
export function stepFileOf(
  path: string,
): { from: number; to: number; id: string; kind: "data" | "code" } | undefined {
  const m = STEP_FILE.exec(path);
  if (!m) return undefined;
  const from = Number(m[1]);
  const to = Number(m[2]);
  return { from, to, id: `${from}-${to}`, kind: m[3] === "json" ? "data" : "code" };
}

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

const STEP_FIELDS = new Set(["$schema", "from", "to", "states"]);

/**
 * The migration steps of a process folder, checked (rule M1): each `migrations/<f>-<t>.json`
 * holds that step; a `.ts` has its `.json`; the steps make one chain whose last `to` is the
 * process's version; each rename targets a state of the chart, or a key a later step renames.
 * `files` are the process folder's definition files; `chartKeys` its chart's state keys.
 */
export function readMigrationSteps(
  files: Record<string, string>,
  version: number | undefined,
  chartKeys: Set<string> | undefined,
): { steps: BundledMigrationStep[]; problems: Array<{ path: string; message: string }> } {
  const problems: Array<{ path: string; message: string }> = [];
  const steps: BundledMigrationStep[] = [];
  const code = new Set<string>();
  for (const path of Object.keys(files).sort()) {
    if (!path.startsWith(MIGRATIONS_FOLDER)) continue;
    const file = stepFileOf(path);
    if (!file) {
      problems.push({ path, message: "a migration step is migrations/<from>-<to>.json (or .ts)" });
      continue;
    }
    if (file.from >= file.to) {
      problems.push({
        path,
        message: `a step goes forward: ${file.from} is not before ${file.to}`,
      });
      continue;
    }
    if (file.kind === "code") {
      code.add(file.id);
      if (files[`${MIGRATIONS_FOLDER}${file.id}.json`] === undefined) {
        problems.push({ path, message: `the step's data, migrations/${file.id}.json, is missing` });
      }
      continue;
    }
    let value: unknown;
    try {
      value = JSON.parse(files[path] as string);
    } catch (e) {
      problems.push({ path, message: `does not parse: ${(e as Error).message}` });
      continue;
    }
    if (!isObject(value)) {
      problems.push({ path, message: "a step holds an object" });
      continue;
    }
    const before = problems.length;
    for (const key of Object.keys(value)) {
      if (!STEP_FIELDS.has(key)) problems.push({ path, message: `unknown field "${key}"` });
    }
    if (value.from !== file.from || value.to !== file.to) {
      problems.push({ path, message: `from and to must be ${file.from} and ${file.to}, as named` });
    }
    const states = value.states;
    if (
      states !== undefined &&
      (!isObject(states) ||
        Object.entries(states).some(([k, v]) => typeof v !== "string" || !v || !k || k === v))
    ) {
      problems.push({ path, message: "states maps old state keys to other, new ones" });
    }
    if (problems.length > before) continue;
    steps.push({
      from: file.from,
      to: file.to,
      ...(states ? { states: { ...(states as Record<string, string>) } } : {}),
    });
  }
  steps.sort((a, b) => a.from - b.from);
  for (const step of steps) if (code.has(stepId(step))) step.code = true;
  // One chain, up to the process's version.
  for (let i = 1; i < steps.length; i++) {
    const [a, b] = [steps[i - 1] as MigrationStep, steps[i] as MigrationStep];
    if (b.from !== a.to) {
      problems.push({
        path: `${MIGRATIONS_FOLDER}${stepId(b)}.json`,
        message: `the steps make one chain: ${stepId(a)} is followed by ${stepId(b)}`,
      });
    }
  }
  const last = steps.at(-1);
  if (last && version !== undefined && last.to !== version) {
    problems.push({
      path: `${MIGRATIONS_FOLDER}${stepId(last)}.json`,
      message: `the last step goes to ${last.to}, not to the process's version ${version}`,
    });
  }
  // Renames target the chart's states, or keys a later step renames again.
  if (chartKeys) {
    steps.forEach((step, i) => {
      const later = new Set(steps.slice(i + 1).flatMap((s) => Object.keys(s.states ?? {})));
      for (const target of Object.values(step.states ?? {})) {
        if (!chartKeys.has(target) && !later.has(target)) {
          problems.push({
            path: `${MIGRATIONS_FOLDER}${stepId(step)}.json`,
            message: `renames a state to "${target}", which the chart does not have`,
          });
        }
      }
    });
  }
  return { steps, problems };
}

/** The steps that take a run from version `from` to `to`, in order; undefined when none do. */
export function stepsBetween(
  steps: readonly BundledMigrationStep[],
  from: number,
  to: number,
): BundledMigrationStep[] | undefined {
  if (from === to) return [];
  const out: BundledMigrationStep[] = [];
  let at = from;
  for (const step of steps) {
    if (step.from < at) continue;
    if (step.from !== at) return undefined;
    out.push(step);
    at = step.to;
    if (at === to) return out;
  }
  return undefined;
}

/** The generated module's export of the steps' functions, by step id; empty when none. */
export function migrationsExport(codeIds: Map<string, string>): string {
  if (!codeIds.size) return "";
  const entries = [...codeIds].map(([id, module]) => `${JSON.stringify(id)}: ${module}.migrate`);
  return `export const migrations = { ${entries.join(", ")} };`;
}

/** The ids of the steps a process module exports a `migrate` for: what the bundle's code has. */
export const MIGRATIONS_EXPORT = "migrations";

/** Whether `path` (in a process folder) is a step's code file. */
export const isStepCode = (path: string) => stepFileOf(path)?.kind === "code";

/** The keys of every state of a chart. */
export function chartKeysOf(chart: ProcessState): Set<string> {
  const keys = new Set<string>();
  const walk = (state: ProcessState) => {
    keys.add(state.key);
    for (const child of state.states ?? []) walk(child);
  };
  walk(chart);
  return keys;
}
