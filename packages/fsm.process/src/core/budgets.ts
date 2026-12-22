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
  // The repacks of the run repositories (statewalker-fsm#414): the loose commits and trees are read
  // for the paths, each loose object packed is read, then removed. 20,640 reads and 4 removes before (22,239 and 14 measured on main just before).
  reads: 31_628,
  lists: 6_060,
  exists: 22_541,
  removes: 5_496,
  bytesWritten: 10_697_235,
  bytesAppended: 12_913_603,
  bytesRead: 49_732_943,
  handlerCalls: 5_683,
  // A trigger is evaluated once for the changes of one turn (statewalker-fsm#272): 7,883 before.
  triggerEvaluations: 5_984,
  // The join reads the summary of its children, not each child (statewalker-fsm#280): 14,048
  // values and 215,864 inputs before.
  triggerValues: 11_968,
  triggerInputs: 11_968,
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
  triggerEvaluations: 468,
  triggerValues: 936,
  triggerInputs: 936,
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

/**
 * The scale scenario's size in the replay-everything mode, which reloads the run twice at every
 * checkpoint: the smallest that still spawns, joins, evicts and reloads a waiting child, and
 * loops once before it continues: 5 children, so the timeline groups them (it shows up to 5
 * tracks), and 25 entries, one visit of the root's loop (statewalker-root#773,
 * statewalker-fsm#259). Below `CI_SCALE`'s floors (5 children, 2 waiting, 100 entries),
 * which took 2.1-2.3 s locally and 3.3 s on CI in workerd's replay mode.
 */
export const REPLAY_SCALE_SIZE = { children: 5, waiting: 1, entries: 25 } as const;

/** The work of the scale scenario at `CI_SCALE` on the Node run store, measured as `MEASURED_WORK`. */
const MEASURED_CI_WORK = {
  writes: 1_212,
  appends: 1_108,
  // Repacking run repositories (statewalker-fsm#414): the run is reopened, and counts its loose
  // objects once (the loose-object folders listed); its 189 stay loose at its end (under
  // `REPACK_AT_END`). 397 reads and 118 lists before.
  reads: 422,
  lists: 151,
  exists: 416,
  removes: 4,
  bytesWritten: 118_749,
  bytesAppended: 135_201,
  bytesRead: 1_773_522,
  handlerCalls: 65,
  // A trigger is evaluated once for the changes of one turn (statewalker-fsm#272): 89 before.
  triggerEvaluations: 72,
  triggerValues: 144,
  triggerInputs: 144,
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
  triggerValues: 12,
  triggerInputs: 12,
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

/** What must work, per runtime (statewalker-root#771; workerd: per tenant, statewalker-root#773). */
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

/** A runtime the sweeps run on: Node, the browser (a Worker on OPFS), workerd (Durable Objects). */
export type ScaleRuntime = keyof typeof SCALE_TARGETS;

/** What must work on one runtime. */
export type ScaleTarget = { subProcesses: number; depth: number; entries: number; runs: number };

/** Sizes at these fractions of a target, to 10x past it. */
const PAST = [0.1, 0.3, 1, 3, 10];

/**
 * A runtime's sweeps (`pnpm scale:sweep --runtime=…`): 10x past each of its targets. The
 * dimensions without a target (waiting, files, data) are sized from the targets beside them.
 */
export function scaleSweepsTo(target: ScaleTarget): Record<ScaleDimension, ScaleSweep> {
  const times = (factors: number[], of: number) => factors.map((f) => Math.round(f * of));
  // Trees 10 wide, a level deeper each, until 10x past the target.
  const treeDepths = [2];
  while (
    subProcessesOf({ width: 10, depth: treeDepths[treeDepths.length - 1] }) <
    target.subProcesses * 10
  ) {
    treeDepths.push(treeDepths[treeDepths.length - 1] + 1);
  }
  return {
    width: {
      sizeOf: "subProcesses",
      target: target.subProcesses,
      points: times(PAST, target.subProcesses).map((width) => ({ width, depth: 1 })),
    },
    depth: {
      sizeOf: "depth",
      target: target.depth,
      points: times(PAST, target.depth).map((depth) => ({ width: 1, depth })),
    },
    tree: {
      sizeOf: "subProcesses",
      target: target.subProcesses,
      points: treeDepths.map((depth) => ({ width: 10, depth })),
    },
    length: {
      sizeOf: "entries",
      target: target.entries,
      points: times(PAST, target.entries).map((entries) => ({ entries })),
    },
    runs: {
      sizeOf: "runs",
      target: target.runs,
      points: times([0.01, 0.1, 1, 3, 10], target.runs)
        .filter((runs) => runs >= 1)
        .map((runs) => ({ runs, entries: 20 })),
    },
    waiting: {
      sizeOf: "waiting",
      points: times([0.01, 0.1, 1], target.subProcesses).map((waiting) => ({
        width: waiting,
        depth: 1,
        waiting,
      })),
    },
    files: {
      sizeOf: "files",
      points: times([0.001, 0.01, 0.1], target.entries).map((files) => ({ files })),
    },
    data: {
      sizeOf: "fileBytes",
      points: [1, 64, 1_024, 16 * 1_024].map((kib) => ({ files: 10, fileBytes: kib * 1_024 })),
    },
  };
}

/** The sweeps of each runtime: 10x past its targets. */
export const RUNTIME_SCALE_SWEEPS: Record<ScaleRuntime, Record<ScaleDimension, ScaleSweep>> = {
  node: scaleSweepsTo(SCALE_TARGETS.node),
  browser: scaleSweepsTo(SCALE_TARGETS.browser),
  workerd: scaleSweepsTo(SCALE_TARGETS.workerd),
};

/**
 * What a runtime enforces in production and its sweep's host does not: a point that completes
 * over one is not workable there (`overLimits`, conformance/scale-report.ts). Filled per runtime
 * below (`RUNTIME_LIMITS`).
 */
export type RuntimeLimits = {
  /** The CPU time one event (a request, an alarm, a message) may take, in ms. */
  cpuMs?: number;
  /** The memory one isolate may hold, in bytes. */
  memoryBytes?: number;
};

/**
 * Each runtime's limits a sweep point is judged by (`RuntimeLimits`). Node and the browser enforce
 * theirs where they run (the sweep's heap and time limits, `SWEEP_POINT_LIMITS`; Chromium's heap).
 * Local workerd enforces none of Cloudflare's but SQLite's value size, which the SQL store never
 * reaches (it writes 256 KiB extents): a point is judged by Cloudflare's documented limits. Its
 * object carries one slice of a run per event (`EVENT_SLICE`, statewalker-fsm#226), so the sweep
 * runs it one request per event and judges the CPU time of its largest event
 * (`ShapeMeasures.eventCpuMs`, statewalker-fsm#295).
 */
export const RUNTIME_LIMITS: Record<ScaleRuntime, RuntimeLimits> = {
  node: {},
  browser: {},
  workerd: {
    /** The default CPU time per invocation (configurable up to 5 minutes on the paid plan). */
    cpuMs: 30_000,
    /** The memory of one isolate: 128 MB (MiB, as the sweep's tables count). */
    memoryBytes: 128 * MiB,
  },
};

/** A dimension's limit, as a sweep found it. */
export type ScaleLimit = {
  /** The largest size of the sweep that was workable: it completed within its runtime's limits. */
  workable: number;
  /** The first size that was not, when the sweep reached one. */
  failsAt?: number;
  /** What failed there. */
  why?: string;
  /** The ticket of a target this limit misses. */
  gap?: string;
};

/** The limits a host's sweep found, and what it was measured on. */
export type HostScaleLimits = {
  /** The build and the machine of the measure. */
  measured: string;
  limits: Partial<Record<ScaleDimension, ScaleLimit>>;
};

/**
 * The documented limits per runtime (statewalker-root#773; the tables are on the ticket), by the
 * host the sweep ran them on (`pnpm scale:sweep --runtime=…`). Sizes are the sweep's
 * (`sizeOf`): sub-processes, levels, history entries, runs, waiting leaves, files, file bytes.
 * Measured, not guaranteed: re-run the sweep after a change that moves them, and update them here.
 */
export const SCALE_LIMITS: Partial<Record<ScaleRuntime, Record<string, HostScaleLimits>>> = {
  browser: {
    // A dedicated Worker on OPFS in headless Chromium. The browser enforces no CPU limit: a point
    // fails on the sweep's own time limit per point (1,200 s) or a crash.
    browser: {
      measured:
        "statewalker-fsm 9ba10ba (after statewalker-root#775's OPFS handle cache), headless Chromium (Playwright), 4-core container, 2026-12-14",
      limits: {
        width: { workable: 3_000, failsAt: 10_000, why: "over 1,200 s (statewalker-fsm#217)" },
        tree: { workable: 1_110, failsAt: 11_110, why: "over 1,200 s" },
        depth: { workable: 1_000 },
        length: { workable: 100_000, failsAt: 300_000, why: "over 1,200 s (434 s at 100,000)" },
        runs: { workable: 1_000 },
        waiting: { workable: 1_000 },
        files: { workable: 10_000 },
        data: { workable: 16_777_216 },
      },
    },
  },
  workerd: {
    // A tenant's runs in one Durable Object. CPU is judged per event: one request per slice of
    // the run, a slice ended by its commits only (`SWEEP_SLICE`, statewalker-fsm#295). Width, depth, length, runs and waiting measured so; tree,
    // files and data at 6304be8, as one event (unchanged since). Re-checked on workerd
    // 1.20261217.1 (statewalker-fsm#295, 2026-12-22): every limit holds but runs. The sweep now
    // counts an event's CPU on the thread that runs the isolate, V8's helper threads left out
    // (statewalker-fsm#510: an assumption about what Cloudflare counts, to confirm with
    // statewalker-fsm#405). A slice's CPU follows the machine's speed: compare like with like.
    EngineObject: {
      measured:
        "statewalker-fsm ff1de73 (per event, sliced by commits only as in production: width, depth, length, runs, waiting; points killed after 900 s), 6304be8 (tree, files, data), local workerd 1.20260730 (Miniflare), 4-core container, 2026-12-15",
      limits: {
        width: {
          workable: 3_000,
          failsAt: 10_000,
          why: "workerd's 10,000 active timeouts per isolate (statewalker-fsm#224)",
        },
        tree: { workable: 1_110, failsAt: 11_110, why: "over 900 s" },
        depth: { workable: 1_000 },
        // 300,000 peaks at the 128 MB limit: passed at ff1de73, over it at 9b46419.
        length: { workable: 100_000, failsAt: 300_000, why: "128 MB peak memory" },
        // 1,000 since statewalker-fsm#520 (a slice admits only as many waiting commits as it
        // holds, and a run's start counts in it): 5 events, the largest 16.3 s on the isolate's
        // thread (28.9 s for the whole process), on workerd 1.20261217.1, a 4-core container,
        // Intel Xeon @ 2.30 GHz (19.0 s in 2 events before the fix on the same machine; 3,000
        // runs: 22.3 s, 15 events). Before it, 48.5 s counting the whole process on
        // statewalker-fsm#295's machine, 51 to 53 s on the isolate's thread on a slower one
        // (statewalker-fsm#510). A slice's CPU follows the machine: deployed check
        // statewalker-fsm#405.
        runs: { workable: 1_000 },
        waiting: { workable: 1_000 },
        files: { workable: 10_000 },
        data: {
          workable: 1_048_576,
          failsAt: 16_777_216,
          why: "964 MB heap (statewalker-fsm#227)",
        },
      },
    },
    // One run per Durable Object, its run index in the directory object: no runs dimension.
    RunObject: {
      measured:
        "statewalker-fsm ff1de73 (per event, sliced by commits only as in production: width, depth, length, waiting; points killed after 900 s), 6304be8 (tree, files, data), local workerd 1.20260730 (Miniflare), 4-core container, 2026-12-15",
      limits: {
        width: {
          workable: 3_000,
          failsAt: 10_000,
          why: "workerd's 10,000 active timeouts per isolate (statewalker-fsm#224)",
        },
        tree: {
          workable: 1_110,
          failsAt: 11_110,
          why: "workerd's 10,000 active timeouts per isolate (statewalker-fsm#224)",
        },
        depth: { workable: 1_000 },
        length: { workable: 100_000, failsAt: 300_000, why: "128 MB peak memory" },
        waiting: { workable: 1_000 },
        files: { workable: 10_000 },
        data: {
          workable: 1_048_576,
          failsAt: 16_777_216,
          why: "964 MB heap (statewalker-fsm#227)",
        },
      },
    },
  },
};

/** The Node sweeps of `pnpm scale:sweep`: 10x past each target. */
export const SCALE_SWEEPS: Record<ScaleDimension, ScaleSweep> = RUNTIME_SCALE_SWEEPS.node;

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
// The apps at scale (statewalker-root#774): the explorer and the debugger in Chromium over runs
// the harness built (`prepareShape`), on each runtime the apps run on. On demand only (each app's
// `pnpm test:scale`); CI runs `CI_APP_SCALE`, which fits `CI_TEST_WALL_MS`.

/** The runtimes the apps run their engine on. */
export type AppRuntime = keyof typeof SCALE_TARGETS;

/** What the apps are measured over: the explorer's runs, the debugger's tree and long history. */
export type AppScaleSizes = {
  /** Runs the explorer lists (each its root alone, a short history). */
  runs: Partial<ScaleShape>;
  /** One run with a tree of sub-processes, for the debugger's run tree and flame chart. */
  tree: Partial<ScaleShape>;
  /** One run with a long history, for the debugger's history list and its pages. */
  history: Partial<ScaleShape>;
};

/** The smallest depth of a `width`-wide tree with at least `count` sub-processes. */
function treeOf(width: number, count: number): Partial<ScaleShape> {
  let depth = 1;
  while (subProcessesOf({ width, depth }) < count) depth++;
  return { width, depth };
}

/**
 * The sizes per runtime, from its targets: 10x the concurrent runs listed (a list holds runs
 * that ended too: 10,000 on Node), the sub-processes and the history entries of one run.
 */
export const APP_SCALE: Record<AppRuntime, AppScaleSizes> = Object.fromEntries(
  Object.entries(SCALE_TARGETS).map(([runtime, target]) => [
    runtime,
    {
      runs: { runs: 10 * target.runs, entries: 20 },
      tree: treeOf(10, target.subProcesses),
      history: { entries: target.entries },
    },
  ]),
) as Record<AppRuntime, AppScaleSizes>;

/**
 * Runs a seed starts at once: the harness starts a shape's runs together, whose cost grows faster
 * than their number (1,000 runs: 76 s, 100: 3.5 s, on Node); a list needs them stored, not run
 * together.
 */
export const APP_SEED_CHUNK = 250;

/** The same at CI size, on every runtime: a seed and a page load within `CI_TEST_WALL_MS`. */
export const CI_APP_SCALE: AppScaleSizes = {
  runs: { runs: 4, entries: 20 },
  tree: { width: 2, depth: 2 },
  history: { entries: 200 },
};

/**
 * When an app is too slow at `APP_SCALE` (a statewalker-fsm ticket each): reported by the
 * explicit runs, not gated in CI.
 */
export const APP_SCALE_BUDGETS = {
  /** From the page's navigation to its first row (a run, a tree node, an entry) shown. */
  firstRenderMs: 2_000,
  /** One interaction until its result shows: a scroll to the list's end, a next page, an expand. */
  interactionMs: 500,
  /** The page's JavaScript heap once the list shows (the page's, not its engine Worker's). */
  heapBytes: 256 * MiB,
} as const;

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
 * The budget of a process's calls (statewalker-fsm#190): the host's (`budget`, what its loader
 * enforces), lowered resource by resource by the process's own (`limits`, its manifest's `stepWallMs`
 * and `stepCpuMs`, read by `manifestLimits`). Never raised; a resource the host's
 * loader does not enforce stays unenforced, so a process is never refused for asking a budget.
 */
export function lowerStepBudget(
  budget: StepBudget,
  limits: { stepWallMs?: number; stepCpuMs?: number },
): StepBudget {
  const out: StepBudget = {};
  if (budget.wallMs !== undefined)
    out.wallMs = Math.min(budget.wallMs, limits.stepWallMs ?? Infinity);
  if (budget.cpuMs !== undefined) out.cpuMs = Math.min(budget.cpuMs, limits.stepCpuMs ?? Infinity);
  return out;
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
