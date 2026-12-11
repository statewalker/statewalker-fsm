// The engine's scale budgets and size bounds (statewalker-root#650, "Scale budgets"; #664). This
// is the one file they live in: the scale scenario, the log and the snapshots read them from here.
// A change to a number here needs a reason in its commit message.
//
// The budgets hold on Node in CI, on the Node run store (`nodeRunStore`, which appends to log
// chunks in place). The browser and workerd run the scale scenario at a tenth of its size, for
// correctness only, on stores without `append` (they rewrite a chunk per entry: statewalker-root
// #652's note on #664); no budget is measured there.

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
  /** The whole scenario, wall clock. */
  totalMs: 60_000,
  /**
   * The peak memory the run holds: the used JavaScript heap plus external memory (buffers),
   * sampled while it runs. Not the process's resident size: V8 grows its heap lazily up to what
   * the machine allows (593 MB resident on CI for a heap that peaks near 150 MB), and a heap
   * capped to force collection made the run twice as slow there.
   */
  peakBytes: 512 * MiB,
  /** Reloading the run (its 1,000 instances, 100 waiting) on another engine. */
  reloadMs: 2_000,
  /** Reading the next `nextEntries` history entries of the run from a stamp. */
  nextEntries: 1_000,
  nextEntriesMs: 200,
} as const;

export type ScaleBudgets = typeof SCALE_BUDGETS;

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

// ---------------------------------------------------------------------------------------------
// PROTOTYPE (statewalker-fsm#195): the scale scenario's work counts, which do not depend on the
// runner. Measured on Node (`pnpm test:scale`, the `counts` of a `scale-json:` line) and given
// HEADROOM.

/** Headroom over the measured counts. */
export const SCALE_COUNT_HEADROOM = 1.25;

/**
 * The counts measured at scale 1 (Node, 2026-12-11; identical in 4 runs but for `lists`, `exists`
 * and `jsonParse`, which moved by at most 5 from timing). Not gated: `stats`, `createExclusive`,
 * `move`, `mkdir` (the Node FilesApi's own calls), the per-file-kind counts (diagnostics only).
 */
const measured = {
  // The run store.
  writes: 111_551,
  appends: 104_616,
  reads: 20_640,
  lists: 6_060,
  exists: 22_541,
  bytesWritten: 10_697_235,
  bytesAppended: 12_913_603,
  bytesRead: 49_732_943,
  /** Distinct paths written or appended. */
  pathsWritten: 3_165,
  // Process code (through the loader).
  handlerCalls: 5_683,
  triggerEvaluations: 7_883,
  // JSON calls in the process while the scenario runs.
  jsonParse: 225_549,
  jsonStringify: 890_766,
} as Record<string, number>;

/** Upper bounds on the scale scenario's work counts (counts the test collects; others ignored). */
export const SCALE_COUNT_BUDGETS: Record<string, number> = Object.fromEntries(
  Object.entries(measured).map(([k, v]) => [k, Math.ceil(v * SCALE_COUNT_HEADROOM)]),
);

/** The count budgets `counts` exceeded, each with its value. */
export function overCountBudget(
  counts: Record<string, unknown>,
  budgets: Record<string, number>,
): string[] {
  const over: string[] = [];
  for (const [name, max] of Object.entries(budgets)) {
    const value = counts[name];
    if (typeof value === "number" && value > max) over.push(`${name} ${value} > ${max}`);
  }
  return over;
}
