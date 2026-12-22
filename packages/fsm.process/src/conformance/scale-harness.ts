// The scale harness (statewalker-root#771): one scenario generator with knobs (`ScaleShape`,
// core/budgets.ts), and what a run of it costs. The sweeps (`pnpm scale:sweep`) run it at growing
// sizes, one dimension at a time; CI runs it small (`CI_SCALE_SWEEPS`). Runner-neutral: a host
// gives its bundler and run store, and what its runtime can measure (CPU time, memory).
//
// The scenario: `runs` runs of one library start at once on one engine. Each run's root (`L0`)
// spawns `width` children, each of which spawns `width` more, `depth` levels down (`L1`..`Ld`);
// the last `waiting` leaves of each run ask for a go-ahead and wait. Once the leaves are settled,
// another engine reloads the runs, and the waiting leaves are answered. The root then writes the
// run's `files` (`fileBytes` each) and loops, writing files, until its history holds `entries`.
//
// One library per depth (a build refuses a spawn cycle, rule B3, so each level is a process of
// its own); width, waiting and files are run parameters, passed down: one build serves every
// width. Chosen over a library per shape by a prototype (statewalker-root#771).

import type { Pacer, RunHandle } from "../core/index.ts";
import {
  BASE_SHAPE,
  DEFAULT_LIMITS,
  type EngineLimits,
  importLoader,
  type ScaleShape,
  SHAPE_FIRST_PAGE,
  SHAPE_WRITES_PER_VISIT,
  subProcessesOf,
} from "../core/index.ts";
import type { ProcessBundle } from "../definitions/index.ts";
import type { ArchiveStore, History } from "../history/index.ts";
import { type Setup, setup, user } from "./engine-scenarios.ts";
import type { ScenarioHost } from "./index.ts";
import { countingLoader, countingRunStore, newScaleWork, type ScaleWork } from "./scale-work.ts";
import { check, json } from "./util.ts";

/** A host of the harness: a scenario host, and its memory where the runtime can read it. */
export type ScaleHost = ScenarioHost & {
  /** The bytes the process holds now (Node: heap used plus external), sampled while it runs. */
  memory?(): number;
  /**
   * The pacer of the scenario's engines, where the host runs it in slices (a Durable Object: one
   * slice per event, statewalker-fsm#295). Optional: the engines commit unpaced without it.
   */
  pacer?: Pacer;
};

/** What one run of the harness's scenario cost. */
export type ShapeMeasures = {
  shape: ScaleShape;
  /** Runs, instances (roots included) and history entries, across the runs. */
  runs: number;
  instances: number;
  entries: number;
  /** Waiting leaves answered. */
  answered: number;
  /** Building the library (ms). */
  buildMs: number;
  /** The whole scenario, build excluded: wall clock and CPU time (ms). */
  wallMs: number;
  cpuMs?: number;
  /**
   * Where the host spread the run over events (workerd: a Durable Object's request, then one alarm
   * per slice, statewalker-fsm#295): how many, and the most CPU time one of them took (ms). A
   * runtime's CPU limit is per event (`RuntimeLimits.cpuMs`).
   */
  events?: number;
  eventCpuMs?: number;
  /**
   * Where the host splits a process's CPU by thread (workerd, statewalker-fsm#510): `cpuMs` and
   * `eventCpuMs` count the thread that runs the isolate; these count the whole process over the
   * run, V8's helper threads of it, and the whole process's largest event (ms).
   */
  processCpu?: { cpuMs: number; v8CpuMs: number; eventCpuMs: number };
  /** The most memory sampled while it ran (bytes), when the host reads it. */
  peakBytes?: number;
  /** Reloading every run on another engine: wall clock and CPU time (ms). */
  reloadMs: number;
  reloadCpuMs?: number;
  /** Reading the first page of the first run's history on a fresh engine (ms). */
  firstPageMs: number;
  /** Where the time went (ms): spawning and settling, the reload, the answers, the root's loop. */
  phasesMs: { start: number; reload: number; answers: number; loop: number };
  /** The run store's and the process code's work, the same on every runner. */
  work: ScaleWork;
};

const file = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;
const level = (i: number) => `L${i}`;

/** The run parameters every level passes down. */
const PARAMETERS = {
  index: { type: "integer" },
  width: { type: "integer" },
  leaves: { type: "integer" },
  waiting: { type: "integer" },
  files: { type: "integer" },
  fileBytes: { type: "integer" },
  rounds: { type: "integer" },
} as const;

const inputs = {
  variables: Object.keys(PARAMETERS).map((name) => ({ name, required: false, description: name })),
};

const OBSERVE = `import { observe } from "@statewalker/fsm.process/triggers";`;

/** `Spread`: spawn `width` children of the next level, each with its index; join them all. */
function spreadFiles(i: number): Record<string, string> {
  const name = level(i);
  return {
    [`${name}/handlers/main/spread.ts`]: [
      `export function Spread(ctx: any) {`,
      `  const v = ctx.variables;`,
      `  const base = (v.index ?? 0) * v.width;`,
      `  const p = { width: v.width, leaves: v.leaves, waiting: v.waiting };`,
      `  for (let i = 0; i < v.width; i++) {`,
      `    ctx.spawn("c" + i, { process: "${level(i + 1)}", item: i, parameters: { ...p, index: base + i } });`,
      `  }`,
      `  v.spawned = v.width;`,
      `}`,
      ``,
    ].join("\n"),
    // The join an author writes: every child completed, read from the summary of Spread's
    // children, one value however many (statewalker-fsm#280).
    [`${name}/triggers/spread.ts`]: [
      OBSERVE,
      `export const Spread = observe({ watch: ["children:Spread", "var:width"] }, (d) => {`,
      `  const children = d.get("children:Spread") as any;`,
      `  return children.completed === d.get("var:width") ? "joined" : undefined;`,
      `});`,
      ``,
    ].join("\n"),
  };
}

const spreadState = (i: number) => ({
  key: "Spread",
  description: "Spawn the next level and wait for every child.",
  outcome: "Every child completed.",
  spawns: [level(i + 1)],
  inputs,
  outputs: { variables: [{ name: "spawned", required: false, description: "Spawned." }] },
  events: { joined: "Every child completed." },
});

/** The root: spread (when the tree has levels), write the run's files, loop for the history. */
function rootFiles(depth: number, version: number): Record<string, string> {
  return {
    "L0/process.json": file({
      name: "L0",
      version,
      description: "The root of a scale run.",
      parameters: { type: "object", properties: PARAMETERS },
    }),
    "L0/process.fsm.json": file({
      key: "L0",
      // A later version changes the chart: a new definition of the same process (`migrate`).
      description: `Spread the tree, write the files, loop for the history.${version > 1 ? ` (version ${version})` : ""}`,
      outcome: "The tree completed, the files are written, the history is long.",
      transitions: [
        ...(depth > 0
          ? [
              ["", "*", "Spread"],
              ["Spread", "joined", "Files"],
            ]
          : [["", "*", "Files"]]),
        ["Files", "written", "Loop"],
        ["Loop", "again", "Loop"],
        ["Loop", "done", ""],
      ],
      states: [
        ...(depth > 0 ? [spreadState(0)] : []),
        {
          key: "Files",
          description: "Write the run's files.",
          outcome: "files.txt and the data files are written.",
          inputs,
          outputs: { files: [{ path: "files.txt", description: "How many files." }] },
          events: { written: "Written." },
        },
        {
          key: "Loop",
          description: "Write a round of files.",
          outcome: "The round is written.",
          inputs,
          outputs: { files: [{ path: "f0.txt", description: "The round." }] },
          events: { again: "Another round.", done: "The last round." },
        },
      ],
    }),
    ...(depth > 0 ? spreadFiles(0) : {}),
    "L0/handlers/main/root.ts": [
      `export async function Files(ctx: any) {`,
      `  const v = ctx.variables;`,
      `  const body = "x".repeat(v.fileBytes ?? 0);`,
      `  for (let j = 0; j < (v.files ?? 0); j++) await ctx.files.write("data/" + j + ".txt", body);`,
      `  await ctx.files.write("files.txt", String(v.files ?? 0));`,
      `}`,
      `export async function Loop(ctx: any) {`,
      `  for (let j = 0; j < ${SHAPE_WRITES_PER_VISIT}; j++) await ctx.files.write("f" + j + ".txt", String(ctx.visit));`,
      `}`,
      ``,
    ].join("\n"),
    "L0/triggers/root.ts": [
      OBSERVE,
      `export const Files = observe({ watch: ["file:/files.txt"] }, (d) =>`,
      `  d.get("file:/files.txt") !== undefined ? "written" : undefined,`,
      `);`,
      `export const Loop = observe({ watch: ["var:rounds"] }, (d) =>`,
      `  (d.get("state:visit") as number) < ((d.get("var:rounds") as number) ?? 1) ? "again" : "done",`,
      `);`,
      ``,
    ].join("\n"),
  };
}

/** A middle level: spread its children, then end. */
function middleFiles(i: number): Record<string, string> {
  const name = level(i);
  return {
    [`${name}/process.json`]: file({
      name,
      version: 1,
      description: `Level ${i} of a scale run.`,
      parameters: { type: "object", properties: PARAMETERS },
    }),
    [`${name}/process.fsm.json`]: file({
      key: name,
      description: "Spread the next level.",
      outcome: "Every child completed.",
      transitions: [
        ["", "*", "Spread"],
        ["Spread", "joined", ""],
      ],
      states: [spreadState(i)],
    }),
    ...spreadFiles(i),
  };
}

/** A leaf: ends at once, or, among the last `waiting` leaves, once its go-ahead is answered. */
function leafFiles(i: number): Record<string, string> {
  const name = level(i);
  return {
    [`${name}/process.json`]: file({
      name,
      version: 1,
      description: "A leaf of a scale run.",
      parameters: { type: "object", properties: PARAMETERS },
    }),
    [`${name}/process.fsm.json`]: file({
      key: name,
      description: "Do one leaf.",
      outcome: "Done.",
      transitions: [
        ["", "*", "Work"],
        ["Work", "done", ""],
      ],
      states: [
        {
          key: "Work",
          description: "Ask for a go-ahead when among the waiting leaves.",
          outcome: "Done.",
          inputs,
          outputs: { variables: [{ name: "go", required: false, description: "The go-ahead." }] },
          events: { done: "Done." },
          asks: { go: { kind: "approval", message: "Go ahead?" } },
        },
      ],
    }),
    [`${name}/handlers/main/work.ts`]: [
      `export function Work(ctx: any) {`,
      `  const v = ctx.variables;`,
      `  if ((v.index ?? 0) >= v.leaves - v.waiting) ctx.form("go");`,
      `}`,
      ``,
    ].join("\n"),
    [`${name}/triggers/work.ts`]: [
      OBSERVE,
      `export const Work = observe({ watch: ["var:index", "var:leaves", "var:waiting", "form:go"] }, (d) => {`,
      `  const i = (d.get("var:index") as number) ?? 0;`,
      `  if (i < (d.get("var:leaves") as number) - (d.get("var:waiting") as number)) return "done";`,
      `  const go = (d.get("form:go") as any)?.status === "answered";`,
      `  return go ? { event: "done", assign: { go: true } } : undefined;`,
      `});`,
      ``,
    ].join("\n"),
  };
}

/**
 * The harness's library for trees of `depth` levels below the root: `L0`..`L<depth>`; the root
 * at `version` (1 by default; a later one is a changed process to migrate to).
 */
export function shapeLibrary(
  depth: number,
  options: { version?: number } = {},
): Record<string, string> {
  const files: Record<string, string> = { ...rootFiles(depth, options.version ?? 1) };
  for (let i = 1; i < depth; i++) Object.assign(files, middleFiles(i));
  if (depth > 0) Object.assign(files, leafFiles(depth));
  return files;
}

/**
 * The engine limits a shape needs: the defaults, raised to its width and its instances, and a
 * group's concurrency to its waiting leaves (a waiting child holds its group's slot, so the
 * `waiting` leaves wait at once only when they all run at once; statewalker-root#773).
 */
export function shapeLimits(shape: ScaleShape): EngineLimits {
  return {
    spawnsPerState: Math.max(DEFAULT_LIMITS.spawnsPerState, shape.width),
    instancesPerRun: Math.max(DEFAULT_LIMITS.instancesPerRun, subProcessesOf(shape) + 1),
    concurrency: Math.max(DEFAULT_LIMITS.concurrency, shape.waiting),
  };
}

async function countEntries(history: History, run: string) {
  let count = 0;
  let since: string | undefined;
  for (;;) {
    const page = await history.page(run, { ...(since ? { since } : {}), limit: 10_000 });
    count += page.entries.length;
    if (!page.next) return count;
    since = page.next;
  }
}

const openRequests = (data: { list(): Array<{ instance: string; record: unknown }> } | undefined) =>
  (data?.list() ?? []).filter(
    ({ record }) =>
      (record as { type: string }).type === "request" &&
      (record as { request: { status: string } }).request.status === "open",
  ) as Array<{ instance: string; record: { state: string; key: string } }>;

/** A shape prepared on a host: its runs started and settled, the waiting leaves waiting. */
export type PreparedShape = {
  shape: ScaleShape;
  setup: Setup;
  runIds: string[];
  handles: RunHandle[];
  /** Instances per run, the root included. */
  perRun: number;
  /** The work since the build: the build's is not counted. */
  work: ScaleWork;
  /** Building the library (ms). */
  buildMs: number;
  /** Starting the runs until they settled (ms). */
  startMs: number;
  /** When the start began (`performance.now()`), and the CPU time then. */
  begin: number;
  cpuBegin?: number;
};

/** What a preparation adds to the harness's setup. */
export type PrepareOptions = {
  /** The archive store of the setup's histories (`history.archive`). */
  archive?: ArchiveStore;
  /** Bundles the loader serves too (a later version of a process, built on its own). */
  bundles?: ProcessBundle[];
  /**
   * The number of the first run (`scale-<firstRun>` on; 0 by default): a store the host gives
   * again fills with runs a chunk at a time (the apps' seeds, statewalker-root#774).
   */
  firstRun?: number;
  /** Entries between two run commits of the setup's histories (`commitEntries`). */
  commitEntries?: number;
};

/**
 * Builds the harness's library for `shape` (over `BASE_SHAPE`), starts its runs on one engine and
 * waits until they settled: the waiting leaves wait, the other runs ran to their end. The work
 * and the time from the start on are the scenario's; the build's are not.
 */
export async function prepareShape(
  host: ScaleHost,
  given: Partial<ScaleShape>,
  options: PrepareOptions = {},
): Promise<PreparedShape> {
  const shape: ScaleShape = { ...BASE_SHAPE, ...given };
  const leaves = shape.depth > 0 ? shape.width ** shape.depth : 0;
  if (shape.waiting > leaves) {
    throw new RangeError(`${shape.waiting} waiting leaves, but the tree has ${leaves}`);
  }
  const perRun = subProcessesOf(shape) + 1;
  const rounds = Math.max(1, Math.ceil(shape.entries / (SHAPE_WRITES_PER_VISIT + 1)));
  const work = newScaleWork();
  const buildBegin = performance.now();
  const extra = options.bundles ?? [];
  const s = await setup(host, shapeLibrary(shape.depth), {
    limits: shapeLimits(shape),
    ...(host.pacer ? { pacer: host.pacer } : {}),
    store: (store) => countingRunStore(store, work),
    ...(options.archive ? { archive: options.archive } : {}),
    ...(options.commitEntries ? { commitEntries: options.commitEntries } : {}),
    loader: (built) => {
      const bundles = new Map(built);
      for (const b of extra) bundles.set(b.manifest.hash, b);
      return countingLoader(
        host.loader?.(bundles) ?? importLoader(async (hash) => bundles.get(hash)),
        work,
      );
    },
  });
  const buildMs = performance.now() - buildBegin;
  Object.assign(work, newScaleWork());
  const begin = performance.now();
  const cpuBegin = host.cpuTime?.();

  const firstRun = options.firstRun ?? 0;
  const runIds = Array.from({ length: shape.runs }, (_, r) => `scale-${firstRun + r}`);
  const parameters = {
    index: 0,
    width: shape.width,
    leaves,
    waiting: shape.waiting,
    files: shape.files,
    fileBytes: shape.fileBytes,
    rounds,
  };
  const process = s.hashes.get("L0") as string;
  const handles = await Promise.all(
    runIds.map((runId) => s.engine.start({ process, actor: user, parameters, runId })),
  );
  await Promise.all(runIds.map((run) => s.history.settled(run)));
  const startMs = performance.now() - begin;
  return {
    shape,
    setup: s,
    runIds,
    handles,
    perRun,
    work,
    buildMs,
    startMs,
    begin,
    ...(cpuBegin !== undefined ? { cpuBegin } : {}),
  };
}

/**
 * Runs the harness's scenario at `shape` (over `BASE_SHAPE`) on the host; checks what it must
 * hold at any size (every run completes with every instance, the waiting leaves wait and are
 * answered, the history holds its entries) and resolves what it cost.
 */
export async function runShape(
  host: ScaleHost,
  given: Partial<ScaleShape>,
  options: PrepareOptions = {},
): Promise<ShapeMeasures> {
  const cpu = host.cpuTime;
  let peak = 0;
  const sample = host.memory
    ? () => {
        peak = Math.max(peak, host.memory?.() ?? 0);
      }
    : undefined;
  const sampler = sample ? setInterval(sample, 25) : undefined;
  try {
    sample?.();
    const prepared = await prepareShape(host, given, options);
    const { shape, setup: s, runIds, handles, perRun, work, buildMs, begin, cpuBegin } = prepared;
    const startMs = prepared.startMs;

    // Every run waits on its waiting leaves; without any, it ran to its end.
    let open = 0;
    for (const run of runIds) open += openRequests(s.engine.data(run)).length;
    check(
      open === shape.waiting * shape.runs,
      `${shape.waiting} leaves wait in each run: ${open} open`,
    );
    if (!shape.waiting) {
      for (const handle of handles) {
        const end = await handle.finished;
        check(end.status === "completed", `the run completes: ${json(end)}`);
      }
    }

    // Another engine reloads every run: resumes the waiting ones, restores the ended ones. Each
    // run's reload, and its checks below, count in the host's slice as a commit: a host that runs
    // in events (a Durable Object) visits its runs over several (statewalker-fsm#520).
    const paced = () => host.pacer?.admit();
    const other = s.another();
    const reloadBegin = performance.now();
    const reloadCpuBegin = cpu?.();
    const resumed = shape.waiting
      ? await Promise.all(
          runIds.map(async (run) => {
            await paced();
            return other.history.resume(run);
          }),
        )
      : [];
    if (!shape.waiting) {
      for (const run of runIds) {
        await paced();
        await other.history.restore(run);
      }
    }
    const reloadMs = performance.now() - reloadBegin;
    const reloadCpuEnd = cpu?.();
    sample?.();

    // The waiting leaves are answered on the engine that reloaded them; each run then ends.
    const answersBegin = performance.now();
    let answered = 0;
    if (shape.waiting) {
      for (const run of runIds) {
        await other.history.settled(run);
        const data = other.engine.data(run);
        check(data, `the reloaded run ${run}'s state data`);
        for (;;) {
          const asks = openRequests(data);
          if (!asks.length) break;
          for (const { instance, record } of asks) {
            const outcome = await data.answer(
              { instance, state: record.state, key: record.key },
              { action: "accept", value: { decision: "approve" } },
              user,
            );
            check(outcome.accepted, `the answer to ${instance} is taken: ${json(outcome)}`);
            answered++;
          }
          await other.history.settled(run);
        }
      }
    }
    const answersMs = performance.now() - answersBegin;
    const loopBegin = performance.now();
    for (const handle of resumed) {
      const end = await handle.finished;
      check(end.status === "completed", `the run completes: ${json(end)}`);
    }
    const history = shape.waiting ? other.history : s.history;
    for (const run of runIds) await history.settled(run);
    const loopMs = performance.now() - loopBegin;
    sample?.();

    // Every instance completed; the history holds the entries asked for.
    let instances = 0;
    let entries = 0;
    for (const run of runIds) {
      await paced();
      const state = await history.restore(run);
      check(
        state.instances.length === perRun,
        `run ${run} has ${perRun} instances: ${state.instances.length}`,
      );
      const notDone = state.instances.filter((i) => i.status !== "completed");
      check(!notDone.length, `every instance of ${run} completed: ${json(notDone.slice(0, 3))}`);
      instances += state.instances.length;
      const count = await countEntries(history, run);
      check(count >= shape.entries, `run ${run}'s history holds ${shape.entries}: ${count}`);
      entries += count;
    }
    const wallMs = performance.now() - begin;
    const cpuEnd = cpu?.();

    // The first page of a run's history, read by an engine that never held it.
    const fresh = s.another();
    const pageBegin = performance.now();
    const page = await fresh.history.page(runIds[0], { limit: SHAPE_FIRST_PAGE });
    const firstPageMs = performance.now() - pageBegin;
    check(page.entries.length > 0, "the first page has entries");

    return {
      shape,
      runs: runIds.length,
      instances,
      entries,
      answered,
      buildMs,
      wallMs,
      ...(cpuBegin !== undefined && cpuEnd !== undefined ? { cpuMs: cpuEnd - cpuBegin } : {}),
      ...(sample ? { peakBytes: peak } : {}),
      reloadMs,
      ...(reloadCpuBegin !== undefined && reloadCpuEnd !== undefined
        ? { reloadCpuMs: reloadCpuEnd - reloadCpuBegin }
        : {}),
      firstPageMs,
      phasesMs: { start: startMs, reload: reloadMs, answers: answersMs, loop: loopMs },
      work,
    };
  } finally {
    if (sampler) clearInterval(sampler);
  }
}
