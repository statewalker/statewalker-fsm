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
