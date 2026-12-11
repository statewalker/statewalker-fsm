// Migration plans (statewalker-root#663): how a run at rest moves to a changed process, computed
// from its stored data only, without writing anything. The ladder, per instance, each by its own
// process: same hash, nothing; the new version's migration steps in order (renames, then the
// step's pure `migrate`); an approved agent-written script; the automatic remap of an active leaf
// whose name appears once in the new chart; then the checks. A plan with problems is never
// applied; history/migration.ts applies a clean one. The agent-written script's shape is owned
// here.
import {
  BUILT_IN_CLEANUP_KINDS,
  type BundledMigrationStep,
  checkSchema,
  indexStates,
  type MigrateResult,
  type ProcessState,
  type StateNode,
  stepId,
  stepsBetween,
} from "../definitions/index.ts";
import type { InstanceSnapshot } from "./engine.ts";
import type { JobRecord } from "./job-records.ts";
import { ROOT_INSTANCE } from "./layout.ts";
import type { Actor, LoadedProcess, ProcessLoader } from "./ports.ts";
import { SPAWN_JOB } from "./spawn-jobs.ts";

/**
 * A migration script an agent wrote, applied only once a person approves it: data, not code. Per
 * instance: state renames, variables set or removed, files written or removed (`null`).
 */
export type AgentScript = {
  /** The agent that wrote it. */
  author: Actor;
  /** What it says it does. */
  note?: string;
  instances: Record<
    string,
    {
      states?: Record<string, string>;
      variables?: { set?: Record<string, unknown>; unset?: string[] };
      files?: Record<string, string | null>;
    }
  >;
};

/**
 * Why a migration cannot apply: `busy` (not at a quiet point), `process` (the new closure lacks
 * the instance's process), `version` (the new version is older), `path` (the active path has no
 * place in the new chart), `inputs` (the data does not fit the active states' declared inputs),
 * `cleanup` (a recorded cleanup's kind is gone), `script` (a step's code is missing or failed, a
 * script's change is not valid), `approval` (an agent-written script applied by no person).
 */
export type MigrationProblemCode =
  | "busy"
  | "process"
  | "version"
  | "path"
  | "inputs"
  | "cleanup"
  | "script"
  | "approval";

export type MigrationProblem = { instance: string; code: MigrationProblemCode; message: string };

/** What one instance's migration does. */
export type InstanceMigration = {
  instance: string;
  process: string;
  from: { hash: string; version: number };
  to: { hash: string; version: number };
  /** The ids of the migration steps that ran (`<from>-<to>`), in order. */
  scripts: string[];
  /** State renames, old key to new; an automatic remap gives the new path below the root. */
  remap: Record<string, string>;
  /** The active path after the migration. */
  path: string[];
  /**
   * The open requests withdrawn (`<state>/<id>`, under their state's name before the migration):
   * asked again once the run goes on.
   */
  withdrawn: string[];
  /** The same requests, as the instance held them before the migration. */
  closed: Array<{ state: string; visit: number; key: string }>;
  /** The instance after the migration. */
  snapshot: InstanceSnapshot;
  /** The instance's data files written (`null`: removed). */
  files: Record<string, string | null>;
  /** The instance's job records after the migration (their visits renamed). */
  jobs: JobRecord[];
};

export type MigrationPlan = {
  run: string;
  /** The root's hashes before and after. */
  from: string;
  to: string;
  /** Nothing to do: the run already runs `to`. */
  same: boolean;
  /** The new pinned closure: the new root's hash and every hash it can spawn. */
  pinned: string[];
  /** The instances that change. */
  instances: InstanceMigration[];
  problems: MigrationProblem[];
};

/** A run at rest, as the plan reads it. */
export type MigrationSource = {
  run: string;
  instances: InstanceSnapshot[];
  /** The paths of an instance's data files. */
  files(instance: string): Promise<string[]>;
  read(instance: string, path: string): Promise<string | undefined>;
  jobs(instance: string): Promise<JobRecord[]>;
};

export type PlanOptions = {
  loader: ProcessLoader;
  /** The new root hash. */
  to: string;
  /** The time of the migration (ms): the scripts' `now`. */
  now: number;
  script?: AgentScript;
};

/** The pinned closure of a root hash: process name to hash, for it and all it can spawn. */
async function closureOf(loader: ProcessLoader, root: string) {
  const byName = new Map<string, string>();
  const seen = new Set<string>();
  const queue = [root];
  while (queue.length) {
    const hash = queue.pop() as string;
    if (seen.has(hash)) continue;
    seen.add(hash);
    const { bundle } = await loader.load(hash);
    byName.set(bundle.manifest.name, hash);
    queue.push(...Object.values(bundle.manifest.spawns));
  }
  return { byName, pinned: [root, ...[...seen].filter((h) => h !== root).sort()] };
}

const renamed = (map: Record<string, string>, key: string) => map[key] ?? key;

/** Renames states everywhere an instance's records name them. */
function renameStates(s: InstanceSnapshot, jobs: JobRecord[], map: Record<string, string>) {
  if (!Object.keys(map).length) return;
  s.machine = { ...s.machine, path: s.machine.path.map((k) => renamed(map, k)) };
  s.visits = Object.fromEntries(Object.entries(s.visits).map(([k, v]) => [renamed(map, k), v]));
  if (s.reasons) {
    s.reasons = Object.fromEntries(Object.entries(s.reasons).map(([k, v]) => [renamed(map, k), v]));
  }
  for (const r of s.stateData ?? []) r.state = renamed(map, r.state);
  for (const r of s.triggers ?? []) r.state = renamed(map, r.state);
  for (const r of s.cleanups ?? []) r.state = renamed(map, r.state);
  for (const r of s.outputs ?? []) r.state = renamed(map, r.state);
  for (const j of jobs) j.by = { ...j.by, state: renamed(map, j.by.state) };
}

/** Whether `path` is a chain of the chart from its root that ends at a leaf. */
function placeOf(chart: ProcessState, path: string[]): { valid: boolean; missing: string[] } {
  const missing: string[] = [];
  if (path[0] !== chart.key) return { valid: false, missing: path.slice(0, 1) };
  let state: ProcessState | undefined = chart;
  for (const key of path.slice(1)) {
    const next: ProcessState | undefined = state?.states?.find((c) => c.key === key);
    if (!next) missing.push(key);
    state = next;
  }
  return { valid: !missing.length && !!state && !state.states?.length, missing };
}

const isFilePath = (path: string) =>
  !!path && !path.startsWith("/") && !path.includes("\\") && !path.split("/").includes("..");

/** Plans the migration of a run at rest to the root hash `to`. Writes nothing. */
export async function planMigration(
  source: MigrationSource,
  options: PlanOptions,
): Promise<MigrationPlan> {
  const { loader } = options;
  const root = source.instances.find((s) => s.instance === ROOT_INSTANCE);
  if (!root) throw new Error(`run ${source.run} has no root instance`);
  const { byName, pinned } = await closureOf(loader, options.to);
  const plan: MigrationPlan = {
    run: source.run,
    from: root.hash,
    to: options.to,
    same: root.hash === options.to,
    pinned,
    instances: [],
    problems: [],
  };
  if (plan.same) return plan;
  const problem = (instance: string, code: MigrationProblemCode, message: string) =>
    plan.problems.push({ instance, code, message });
  for (const instance of source.instances) {
    if (instance.status !== "running") continue;
    const id = instance.instance;
    const old = await loader.load(instance.hash);
    const name = old.bundle.manifest.name;
    const hash = byName.get(name);
    if (!hash) {
      problem(id, "process", `the new version of the run does not run "${name}"`);
      continue;
    }
    if (hash === instance.hash) continue;
    const next = await loader.load(hash);
    const jobs = await source.jobs(id);
    // A quiet point: nothing under way.
    if (instance.transition) problem(id, "busy", "a transition is under way");
    if (instance.cancel) problem(id, "busy", "it is being cancelled");
    for (const job of jobs) {
      const inFlight = job.status === "started" || job.status === "running";
      if (inFlight && !(job.kind === SPAWN_JOB && job.handle !== undefined)) {
        problem(id, "busy", `the job "${job.key}" is ${job.status}`);
      }
    }
    const migration = await planInstance(instance, jobs, old, next, hash, source, options, problem);
    plan.instances.push(migration);
  }
  if (options.script) {
    for (const id of Object.keys(options.script.instances)) {
      if (!plan.instances.some((m) => m.instance === id)) {
        problem(id, "script", "the script names an instance that does not migrate");
      }
    }
  }
  return plan;
}

async function planInstance(
  before: InstanceSnapshot,
  jobsBefore: JobRecord[],
  old: LoadedProcess,
  next: LoadedProcess,
  hash: string,
  source: MigrationSource,
  options: PlanOptions,
  problem: (instance: string, code: MigrationProblemCode, message: string) => void,
): Promise<InstanceMigration> {
  const id = before.instance;
  const s = structuredClone(before);
  const jobs = structuredClone(jobsBefore);
  const files = new Map<string, string | null>();
  const from = old.bundle.manifest.version;
  const to = next.bundle.manifest.version;
  const chart = next.bundle.chart;
  const scripts: string[] = [];
  /** Each state of the original path and visits: its key now. */
  const composed = new Map<string, string>(
    [...before.machine.path, ...Object.keys(before.visits)].map((k) => [k, k]),
  );
  const rename = (map: Record<string, string>) => {
    renameStates(s, jobs, map);
    for (const [k, v] of composed) composed.set(k, renamed(map, v));
  };
  const readFile = async (path: string) =>
    files.has(path) ? (files.get(path) ?? undefined) : source.read(id, path);
  const listFiles = async () => {
    const all = new Set(await source.files(id));
    for (const [path, content] of files) {
      if (content === null) all.delete(path);
      else all.add(path);
    }
    return [...all].sort();
  };
  const writeFiles = (changes: Record<string, string | null> | undefined, what: string) => {
    for (const [path, content] of Object.entries(changes ?? {})) {
      if (!isFilePath(path) || (content !== null && typeof content !== "string")) {
        problem(id, "script", `${what} writes "${path}", not a file of the instance's data`);
        continue;
      }
      files.set(path, content);
    }
  };

  if (from > to) problem(id, "version", `version ${to} is older than the run's ${from}`);
  // 1. The new version's steps, in order.
  const steps: BundledMigrationStep[] =
    stepsBetween(next.bundle.manifest.migrations ?? [], from, to) ?? [];
  for (const step of steps) {
    const stepName = stepId(step);
    scripts.push(stepName);
    rename(step.states ?? {});
    if (!step.code) continue;
    const migrate = next.module.migrations?.[stepName];
    if (!migrate) {
      problem(id, "script", `the step ${stepName} has no migrate function`);
      continue;
    }
    let result: MigrateResult;
    try {
      result =
        (await migrate(
          {
            path: [...s.machine.path],
            variables: structuredClone(s.variables),
            files: await listFiles(),
          },
          {
            from: step.from,
            to: step.to,
            run: source.run,
            instance: id,
            now: options.now,
            readFile,
          },
        )) ?? {};
    } catch (error) {
      problem(id, "script", `the step ${stepName} failed: ${(error as Error).message}`);
      continue;
    }
    if (result.variables !== undefined) s.variables = structuredClone(result.variables);
    if (result.path !== undefined) s.machine = { ...s.machine, path: [...result.path] };
    writeFiles(result.files, `the step ${stepName}`);
  }
  // 2. An agent-written script, approved.
  const agent = options.script?.instances[id];
  if (agent) {
    rename(agent.states ?? {});
    for (const [k, v] of Object.entries(agent.variables?.set ?? {})) {
      s.variables[k] = structuredClone(v);
    }
    for (const k of agent.variables?.unset ?? []) delete s.variables[k];
    writeFiles(agent.files, "the agent's script");
  }
  // 3. The automatic remap of an active leaf whose name appears once in the new chart.
  const remap: Record<string, string> = {};
  for (const [k, v] of composed) if (k !== v) remap[k] = v;
  const nodes = indexStates(chart);
  if (!placeOf(chart, s.machine.path).valid) {
    const leaf = s.machine.path.at(-1);
    const found: StateNode[] = nodes.filter((n) => n.config.key === leaf);
    if (leaf && found.length === 1 && (found[0] as StateNode).isLeaf) {
      const node = found[0] as StateNode;
      s.machine = { ...s.machine, path: [...node.path] };
      const original = [...composed].find(([, v]) => v === leaf)?.[0] ?? leaf;
      remap[original] = node.path.slice(1).join("/");
    }
  }
  // 4. The checks.
  const place = placeOf(chart, s.machine.path);
  if (!place.valid) {
    problem(
      id,
      "path",
      place.missing.length
        ? `the active states ${place.missing.join(", ")} have no place in the new chart`
        : `the active path ${s.machine.path.join("/")} does not end at a leaf of the new chart`,
    );
  }
  const configs = new Map<string, ProcessState>([
    [chart.key, chart],
    ...nodes.map((n): [string, ProcessState] => [n.config.key, n.config]),
  ]);
  const active = new Set(s.machine.path);
  // States the migration enters: a new visit each (their handlers run when the run goes on).
  const renamedPath = new Set(before.machine.path.map((k) => composed.get(k) ?? k));
  for (const key of s.machine.path) {
    if (!renamedPath.has(key)) s.visits[key] = (s.visits[key] ?? 0) + 1;
  }
  const isActive = (state: string, visit: number) => active.has(state) && s.visits[state] === visit;
  // Forms: an open request stays if its ask is still declared and accepts its draft.
  const withdrawn: string[] = [];
  const closed: InstanceMigration["closed"] = [];
  const originalOf = (state: string) => [...composed].find(([, v]) => v === state)?.[0] ?? state;
  const kept = [];
  for (const record of s.stateData ?? []) {
    const alive = isActive(record.state, record.visit);
    if (record.type === "request" && record.request.status === "open") {
      const ask = alive ? configs.get(record.state)?.asks?.[record.key] : undefined;
      const fits =
        ask &&
        (record.draft === undefined || checkSchema(ask.schema, record.draft.value).length === 0);
      if (!fits) {
        const state = originalOf(record.state);
        withdrawn.push(`${state}/${record.key}`);
        closed.push({ state, visit: record.visit, key: record.key });
        continue;
      }
    }
    if (alive) kept.push(record);
  }
  if (kept.length) s.stateData = kept;
  else delete s.stateData;
  const triggers = (s.triggers ?? []).filter((r) => isActive(r.state, r.visit));
  if (triggers.length) s.triggers = triggers;
  else delete s.triggers;
  const outputs = (s.outputs ?? []).filter((r) => isActive(r.state, r.visit));
  if (outputs.length) s.outputs = outputs;
  else delete s.outputs;
  for (const cleanup of s.cleanups ?? []) {
    if (cleanup.done || isActive(cleanup.state, cleanup.visit)) continue;
    const known =
      BUILT_IN_CLEANUP_KINDS.includes(cleanup.kind) || cleanup.kind in next.module.cleanups;
    if (!known) {
      problem(
        id,
        "cleanup",
        `the cleanup "${cleanup.key}" of ${cleanup.state} is of kind "${cleanup.kind}", which the new version does not have`,
      );
    }
  }
  // The data fits the active states' declared inputs.
  const present = new Set(await listFiles());
  for (const key of s.machine.path) {
    const inputs = configs.get(key)?.inputs;
    for (const v of inputs?.variables ?? []) {
      if (v.required !== false && s.variables[v.name] === undefined) {
        problem(id, "inputs", `${key} needs the variable "${v.name}"`);
      }
    }
    for (const f of inputs?.files ?? []) {
      if (f.required !== false && !present.has(f.path)) {
        problem(id, "inputs", `${key} needs the file "${f.path}"`);
      }
    }
  }
  s.hash = hash;
  return {
    instance: id,
    process: next.bundle.manifest.name,
    from: { hash: before.hash, version: from },
    to: { hash, version: to },
    scripts,
    remap,
    path: [...s.machine.path],
    withdrawn,
    closed,
    snapshot: s,
    files: Object.fromEntries(files),
    jobs,
  };
}
