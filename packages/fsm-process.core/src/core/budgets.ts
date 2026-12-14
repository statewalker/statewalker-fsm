// The engine's scale budgets and size bounds (statewalker-root#650, "Scale budgets"; #664). This
// is the one file they live in: the scale scenario, the log and the snapshots read them from here.
// A change to a number here needs a reason in its commit message.
//
// The budgets hold on Node, on the Node run store (`nodeRunStore`, which appends to log chunks in
// place), checked by the explicit command `pnpm test:scale`, never in a pull request's CI
// (statewalker-root#771; the CI gate is below, "The CI scale gate"). Every CI host (Node, the
// browser, workerd) runs the scale scenario at `CI_SCALE`, for correctness; the browser and
// workerd stores have no `append` (they rewrite a chunk per entry: statewalker-root#652's note on
// #664); no time is measured there.
//
// What the gate checks (statewalker-fsm#195): what does not depend on the runner's latency. The
// work counts are the same on every runner; CPU time depends on the runner's CPU only (26-47 s
// on 20 GitHub runners, where wall time went from 41 to 71 s for the same CPU time: the answers
// phase waits on I/O). Wall time is measured and reported as a warning, not gated.

const MiB = 1024 * 1024;

/** When a log chunk closes (besides at a run commit): bytes and entries. Host-configurable. */
export const LOG_CHUNK_LIMITS = { bytes: 1 * MiB, entries: 10_000 } as const;

/** Inline data of one instance's snapshot above this many bytes goes to referenced files. */
export const INLINE_DATA_LIMIT = 256 * 1024;

/** The scale scenario's size and the budgets it meets (at scale 1). */
export const SCALE_BUDGETS = {
  /** Children the root spawns. */
  children: 1_000,
  /** Of them, the children still waiting (an open request) when the run reloads. */
  waiting: 100,
  /** History entries of the run, across its instances. */
  entries: 100_000,
  /** The whole scenario, wall clock: a warning only (see above). */
  totalMs: 60_000,
  /**
   * The CPU time of the whole scenario (user and system, the process's threads included): 1.27x
   * the slowest of 20 GitHub runners (47.4 s); builds 2x slower by CPU work took 70-114 s.
   */
  cpuMs: 60_000,
  /**
   * The peak memory the run holds: the used JavaScript heap plus external memory (buffers),
   * sampled while it runs. Not the process's resident size: V8 grows its heap lazily up to what
   * the machine allows (593 MB resident on CI for a heap that peaks near 150 MB), and a heap
   * capped to force collection made the run twice as slow there.
   */
  peakBytes: 512 * MiB,
  /** Reloading the run (its 1,000 instances, 100 waiting) on another engine, wall clock: a warning. */
  reloadMs: 2_000,
  /**
   * The CPU time of that reload, its file reads on other threads included: 0.73-2.03 s on 20
   * GitHub runners, where its wall time took up to 1.88 s of its 2 s.
   */
  reloadCpuMs: 3_000,
  /**
   * One answer to a waiting child, wall clock: the answers phase (from the first answer to the
   * root's step out of `Spread`) per waiting child. A warning only. 11-14 ms locally
   * (statewalker-fsm#199); the root's loop no longer counts in it.
   */
  answerMs: 50,
  /** The CPU time of the answers phase: 1.07-1.26 s locally for the 100 answers. */
  answersCpuMs: 3_000,
  /** Reading the next `nextEntries` history entries of the run from a stamp. */
  nextEntries: 1_000,
  nextEntriesMs: 200,
} as const;

export type ScaleBudgets = typeof SCALE_BUDGETS;

/** Headroom of the work budgets over the work measured. */
const WORK_HEADROOM = 1.1;

/**
 * The work of the scale scenario at scale 1 on the Node run store (conformance/scale-work.ts), as
 * measured, the same on every runner. More work than its budget is a regression; a change that
 * legitimately moves a count updates it here, with its reason.
 */
const MEASURED_WORK = {
  writes: 111_551,
  appends: 104_616,
  reads: 20_640,
  lists: 6_060,
  exists: 22_541,
  removes: 4,
  bytesWritten: 10_697_235,
  bytesAppended: 12_913_603,
  bytesRead: 49_732_943,
  handlerCalls: 5_683,
  triggerEvaluations: 7_883,
} as const;

export type ScaleWorkBudgets = { readonly [K in keyof typeof MEASURED_WORK]: number };

/**
 * The work of the answers phase alone (statewalker-fsm#199), measured as `MEASURED_WORK`: an
 * answer reloads its evicted child from the records the engine parked, without reading the store.
 * The whole scenario's budgets would not see it grow: it is under 1% of the run's work.
 */
const MEASURED_ANSWERS_WORK = {
  writes: 755,
  appends: 469,
  reads: 0,
  lists: 0,
  exists: 184,
  removes: 0,
  bytesWritten: 458_141,
  bytesAppended: 111_893,
  bytesRead: 0,
  handlerCalls: 184,
  triggerEvaluations: 552,
} as const satisfies ScaleWorkBudgets;

const withHeadroom = (measured: ScaleWorkBudgets): ScaleWorkBudgets =>
  Object.fromEntries(
    Object.entries(measured).map(([key, value]) => [key, Math.ceil(value * WORK_HEADROOM)]),
  ) as unknown as ScaleWorkBudgets;

/** The most work the scale scenario may do: what it did, with headroom. */
export const SCALE_WORK_BUDGETS: ScaleWorkBudgets = withHeadroom(MEASURED_WORK);

/** The most work its answers phase may do: what it did, with headroom. */
export const SCALE_ANSWERS_WORK_BUDGETS: ScaleWorkBudgets = withHeadroom(MEASURED_ANSWERS_WORK);

// ---------------------------------------------------------------------------------------------
// The CI scale gate (statewalker-root#771; the human's rule, 2026-12-14): big numbers run only
// through the explicit commands (`pnpm test:scale`, `pnpm scale:sweep`), never in a pull
// request's CI. There each test has about `CI_TEST_WALL_MS` of wall clock: the CI variants'
// sizes are chosen to fit it (about half of it locally), and they check work counts and
// correctness, not times.

/** The wall-clock budget of one test in a pull request's CI. A sizing rule: reported, not gated. */
export const CI_TEST_WALL_MS = 2_000;

/**
 * The fraction of the scale scenario's size every CI host runs it at (Node, Chromium, workerd):
 * 10 children, 1,000 entries; 0.3-0.5 s alone locally, up to 1 s beside the other test files.
 */
export const CI_SCALE = 0.01;

/** The work of the scale scenario at `CI_SCALE` on the Node run store, measured as `MEASURED_WORK`. */
const MEASURED_CI_WORK = {
  writes: 1_212,
  appends: 1_108,
  reads: 397,
  lists: 118,
  exists: 416,
  removes: 4,
  bytesWritten: 118_749,
  bytesAppended: 135_201,
  bytesRead: 1_773_522,
  handlerCalls: 65,
  triggerEvaluations: 89,
} as const satisfies ScaleWorkBudgets;

/** The work of its answers phase at `CI_SCALE`. */
const MEASURED_CI_ANSWERS_WORK = {
  writes: 13,
  appends: 7,
  reads: 0,
  lists: 0,
  exists: 2,
  removes: 0,
  bytesWritten: 6_403,
  bytesAppended: 1_439,
  bytesRead: 0,
  handlerCalls: 2,
  triggerEvaluations: 6,
} as const satisfies ScaleWorkBudgets;

/** The most work the scale scenario may do at `CI_SCALE`. */
export const CI_SCALE_WORK_BUDGETS: ScaleWorkBudgets = withHeadroom(MEASURED_CI_WORK);

/** The most work its answers phase may do at `CI_SCALE`. */
export const CI_SCALE_ANSWERS_WORK_BUDGETS: ScaleWorkBudgets =
  withHeadroom(MEASURED_CI_ANSWERS_WORK);

// ---------------------------------------------------------------------------------------------
// The scale sweeps (statewalker-root#771): the harness's scenario (conformance/scale-harness.ts)
// at growing sizes, one dimension at a time, to 10x past the targets to find where cost bends
// and what fails first. The full sweeps run only through `pnpm scale:sweep`; CI runs the small
// sweeps below, checking correctness and that the work grows linearly.

/** One point of a sweep: the knobs of the harness's scenario. */
export type ScaleShape = {
  /** Children each instance spawns, at every level but the last (1: a chain). */
  width: number;
  /** Levels of sub-processes below the root (0: the root alone). */
  depth: number;
  /** History entries each run holds at least: the root loops, one entry a visit, until then. */
  entries: number;
  /** Runs started at once on one engine. */
  runs: number;
  /** Leaves left with an open request (HITL) at once, answered after a reload. */
  waiting: number;
  /** Files each run writes, and the bytes of each. */
  files: number;
  fileBytes: number;
};

/** The shape every sweep point starts from: one run, its root alone. */
export const BASE_SHAPE: ScaleShape = {
  width: 1,
  depth: 0,
  entries: 0,
  runs: 1,
  waiting: 0,
  files: 0,
  fileBytes: 64,
};

/** What must work, per runtime (statewalker-root#771). */
export const SCALE_TARGETS = {
  node: { subProcesses: 10_000, depth: 100, entries: 1_000_000, runs: 1_000 },
  browser: { subProcesses: 1_000, depth: 100, entries: 100_000, runs: 100 },
  workerd: { subProcesses: 1_000, depth: 100, entries: 100_000, runs: 100 },
} as const;

/** What a sweep measures its size by: a knob, or the sub-processes of a tree. */
export type ScaleSizeOf = keyof ScaleShape | "subProcesses";

/** One dimension's sweep: its points (over `BASE_SHAPE`), what sizes them, its Node target. */
export type ScaleSweep = {
  sizeOf: ScaleSizeOf;
  points: ReadonlyArray<Partial<ScaleShape>>;
  target?: number;
};

export type ScaleDimension =
  | "width"
  | "depth"
  | "tree"
  | "length"
  | "runs"
  | "waiting"
  | "files"
  | "data";

/** The sub-processes of a shape's tree in one run: width + width^2 + ... + width^depth. */
export function subProcessesOf(shape: Pick<ScaleShape, "width" | "depth">): number {
  let total = 0;
  let level = 1;
  for (let d = 0; d < shape.depth; d++) {
    level *= shape.width;
    total += level;
  }
  return total;
}

/** The size a sweep reads off a shape. */
export function sizeOf(shape: ScaleShape, by: ScaleSizeOf): number {
  return by === "subProcesses" ? subProcessesOf(shape) : shape[by];
}

const node = SCALE_TARGETS.node;

/** Files each visit of the harness's root `Loop` writes: one history entry each, plus the step's. */
export const SHAPE_WRITES_PER_VISIT = 20;

/** The entries of the first history page the harness reads (`firstPageMs`). */
export const SHAPE_FIRST_PAGE = 100;

/** The entries of each page when an operation reads a run's whole history (`page`, `restore`). */
export const SHAPE_SCAN_PAGE = 10_000;

/** Each sweep point's process, by default: killed past `timeoutS`, its heap capped at `heapMiB`. */
export const SWEEP_POINT_LIMITS = { timeoutS: 1_800, heapMiB: 4_096 } as const;

/** The Node sweeps of `pnpm scale:sweep`: 10x past each target. */
export const SCALE_SWEEPS: Record<ScaleDimension, ScaleSweep> = {
  width: {
    sizeOf: "subProcesses",
    target: node.subProcesses,
    points: [1_000, 3_000, 10_000, 30_000, 100_000].map((width) => ({ width, depth: 1 })),
  },
  depth: {
    sizeOf: "depth",
    target: node.depth,
    points: [10, 30, 100, 300, 1_000].map((depth) => ({ width: 1, depth })),
  },
  tree: {
    sizeOf: "subProcesses",
    target: node.subProcesses,
    points: [2, 3, 4, 5].map((depth) => ({ width: 10, depth })),
  },
  length: {
    sizeOf: "entries",
    target: node.entries,
    points: [100_000, 300_000, 1_000_000, 3_000_000, 10_000_000].map((entries) => ({ entries })),
  },
  runs: {
    sizeOf: "runs",
    target: node.runs,
    points: [10, 100, 1_000, 3_000, 10_000].map((runs) => ({ runs, entries: 20 })),
  },
  waiting: {
    sizeOf: "waiting",
    points: [100, 1_000, 10_000].map((waiting) => ({ width: waiting, depth: 1, waiting })),
  },
  files: {
    sizeOf: "files",
    points: [1_000, 10_000, 100_000].map((files) => ({ files })),
  },
  data: {
    sizeOf: "fileBytes",
    points: [1, 64, 1_024, 16 * 1_024].map((kib) => ({ files: 10, fileBytes: kib * 1_024 })),
  },
};

/**
 * The same dimensions at CI size (`CI_TEST_WALL_MS` each): two points 4x apart, for correctness
 * and for work that grows linearly (work counts are the same on every runner).
 */
export const CI_SCALE_SWEEPS: Record<ScaleDimension, ScaleSweep> = {
  width: { sizeOf: "subProcesses", points: [10, 40].map((width) => ({ width, depth: 1 })) },
  depth: { sizeOf: "depth", points: [4, 16].map((depth) => ({ width: 1, depth })) },
  tree: { sizeOf: "subProcesses", points: [2, 3].map((depth) => ({ width: 4, depth })) },
  length: { sizeOf: "entries", points: [250, 1_000].map((entries) => ({ entries })) },
  runs: { sizeOf: "runs", points: [2, 8].map((runs) => ({ runs, entries: 20 })) },
  waiting: {
    sizeOf: "waiting",
    points: [4, 16].map((waiting) => ({ width: waiting, depth: 1, waiting })),
  },
  files: { sizeOf: "files", points: [25, 100].map((files) => ({ files })) },
  data: {
    sizeOf: "fileBytes",
    points: [16, 64].map((kib) => ({ files: 4, fileBytes: kib * 1_024 })),
  },
};

// ---------------------------------------------------------------------------------------------
// The operations at scale (statewalker-root#772): what an operator does to the largest runs that
// work, each on the harness's scenario (conformance/scale-operations.ts) prepared at a sweep
// point and measured on its own. A group shares one prepared shape: its operations run on it in
// order (a reload, then a cancel of the reloaded tree; a page, a restore, a restart, then the
// archive that moves the run off the store). On demand only (`pnpm scale:sweep <group>`), 10x
// past the targets; CI runs the small sweeps below.

/** An operation the sweeps measure. */
export type ScaleOperation =
  | "reload"
  | "cancel"
  | "terminate"
  | "page"
  | "restore"
  | "restart"
  | "archive"
  | "migrate";

/** A group of operations measured on one prepared shape, in order. */
export type ScaleOperationGroup = "reload" | "terminate" | "history" | "migrate";

/** A group's sweep: its points, what sizes them, its Node target, and its operations in order. */
export type ScaleOperationSweep = ScaleSweep & { operations: readonly ScaleOperation[] };

/** A tree of `10^depth` leaves, every one waiting for an answer: a live tree of that size. */
const waitingTree = (width: number, depth: number): Partial<ScaleShape> => ({
  width,
  depth,
  waiting: width ** depth,
});

/** The Node sweeps of the operations: 10x past each target. */
export const SCALE_OPERATION_SWEEPS: Record<ScaleOperationGroup, ScaleOperationSweep> = {
  reload: {
    operations: ["reload", "cancel"],
    sizeOf: "subProcesses",
    target: node.subProcesses,
    points: [2, 3, 4, 5].map((depth) => waitingTree(10, depth)),
  },
  terminate: {
    operations: ["terminate"],
    sizeOf: "subProcesses",
    target: node.subProcesses,
    points: [2, 3, 4, 5].map((depth) => waitingTree(10, depth)),
  },
  history: {
    operations: ["page", "restore", "archive", "restart"],
    sizeOf: "entries",
    target: node.entries,
    points: [100_000, 300_000, 1_000_000, 3_000_000, 10_000_000].map((entries) => ({ entries })),
  },
  migrate: {
    operations: ["migrate"],
    sizeOf: "runs",
    target: node.runs,
    points: [10, 100, 1_000, 3_000, 10_000].map((runs) => ({ runs, ...waitingTree(1, 1) })),
  },
};

/** The same groups at CI size (`CI_TEST_WALL_MS` each): two points apart, for correctness. */
export const CI_SCALE_OPERATION_SWEEPS: Record<ScaleOperationGroup, ScaleOperationSweep> = {
  reload: {
    ...SCALE_OPERATION_SWEEPS.reload,
    target: undefined,
    points: [2, 3].map((d) => waitingTree(2, d)),
  },
  terminate: {
    ...SCALE_OPERATION_SWEEPS.terminate,
    target: undefined,
    points: [2, 3].map((d) => waitingTree(2, d)),
  },
  history: {
    ...SCALE_OPERATION_SWEEPS.history,
    target: undefined,
    points: [250, 1_000].map((entries) => ({ entries })),
  },
  migrate: {
    ...SCALE_OPERATION_SWEEPS.migrate,
    target: undefined,
    points: [2, 8].map((runs) => ({ runs, ...waitingTree(1, 1) })),
  },
};

// ---------------------------------------------------------------------------------------------
// Step budgets (statewalker-fsm#115): what one call of process code (a handler, a trigger's
// evaluation, an exit handler, a cleanup attempt, a migration step) may take. Only a loader that
// runs process code in another isolate or thread can stop it: code in the engine's own isolate
// blocks the engine's timers too. So the budget is the isolating loader's option, and a loader
// states what it enforces (`ProcessLoader.budget`); a runtime that cannot measure CPU time refuses
// a CPU budget (`StepBudgetUnsupportedError`) rather than ignore it.

/** A step budget: the wall time and the CPU time one call of process code may take. */
export type StepBudget = {
  /** Wall-clock milliseconds, from the call's start to its result. */
  wallMs?: number;
  /** CPU milliseconds the call's code runs (time it awaits the engine or a timer is not counted). */
  cpuMs?: number;
};

/**
 * The least wall time a worker of an isolating loader has to load a bundle: start the worker, run
 * the shim and the module's top-level code. A call's budget bounds process code; starting a cold
 * worker on a busy machine is the runtime's, so loading is bounded by the larger of this and the
 * calls' wall budget (statewalker/statewalker-fsm#211).
 */
export const LOAD_WALL_FLOOR_MS = 10_000;

/**
 * The step budget of an isolating loader given none. A handler makes its data so and returns, a
 * trigger is a pure observation: both take milliseconds. Long work is a recorded job.
 */
export const DEFAULT_STEP_BUDGET: Readonly<Required<StepBudget>> = { wallMs: 30_000, cpuMs: 2_000 };

/** The resource a call ran out of. */
export type BudgetResource = "wall" | "cpu";

/** A call of process code stopped because it exceeded its step budget. */
export class StepBudgetError extends Error {
  readonly resource: BudgetResource;
  readonly limitMs: number;
  constructor(resource: BudgetResource, limitMs: number) {
    super(`it exceeded its ${resource === "cpu" ? "CPU" : "wall-time"} budget of ${limitMs} ms`);
    this.name = "StepBudgetError";
    this.resource = resource;
    this.limitMs = limitMs;
  }
}

/**
 * Whether `error` is a {@link StepBudgetError}, by its shape: a loader of another bundle of this
 * package (an entry built apart) throws its own copy of the class.
 */
export function isStepBudgetError(error: unknown): error is StepBudgetError {
  if (error instanceof StepBudgetError) return true;
  const e = error as Partial<StepBudgetError> | null;
  return (
    typeof e === "object" &&
    e !== null &&
    e.name === "StepBudgetError" &&
    (e.resource === "cpu" || e.resource === "wall") &&
    typeof e.limitMs === "number"
  );
}

/** A loader asked for a budget its runtime cannot enforce (the browser measures no CPU time). */
export class StepBudgetUnsupportedError extends Error {
  readonly resource: BudgetResource;
  constructor(resource: BudgetResource, runtime: string) {
    super(
      `${runtime} cannot enforce a ${resource === "cpu" ? "CPU" : "wall-time"} step budget: it cannot ${resource === "cpu" ? "measure the CPU time of a worker" : "stop a call"}`,
    );
    this.name = "StepBudgetUnsupportedError";
    this.resource = resource;
  }
}

/**
 * The budget a loader enforces: the host's, or {@link DEFAULT_STEP_BUDGET} for what it leaves
 * out, keeping only the resources the runtime can measure (`supports`). A resource the host asked
 * for and the runtime cannot measure is refused.
 */
export function stepBudgetOf(
  given: StepBudget | undefined,
  supports: Record<BudgetResource, boolean>,
  runtime: string,
): StepBudget {
  const out: StepBudget = {};
  // CPU first: a runtime that measures no CPU time says so before anything else.
  for (const resource of ["cpu", "wall"] as const) {
    const field = resource === "wall" ? "wallMs" : "cpuMs";
    const value = given?.[field];
    if (value !== undefined && !(Number.isFinite(value) && value > 0)) {
      throw new RangeError(`step budget ${field} must be a positive number of milliseconds`);
    }
    if (!supports[resource]) {
      if (value !== undefined) throw new StepBudgetUnsupportedError(resource, runtime);
      continue;
    }
    out[field] = value ?? DEFAULT_STEP_BUDGET[field];
  }
  return out;
}
