// The memory profile of the Durable Object hosts (statewalker-fsm#412): an object has 128 MB, and
// the defaults of the run store, the restore checkpoints and the git layer are sized for a
// desktop. `RunObject`, `RunDirectory` and `EngineObject` use this profile unless their options
// give another (`memory`).
import type { VcsMemoryProfile } from "../adapters/vcs/index.ts";

/** What a Durable Object host may hold in memory. */
export type DurableObjectMemoryProfile = {
  /** The SQL run store's `wholeReadLimit`: content bytes one query returns at most. */
  wholeReadLimit?: number;
  /** Estimated bytes the restore checkpoints may hold (`HistoryOptions.restoreCheckpointBytes`). */
  restoreCheckpointBytes?: number;
  /** The git layer's limits (`VcsOptions.memory`): bundles' delta search and import. */
  vcs?: VcsMemoryProfile;
  /**
   * Estimated bytes the facts kept between history queries hold at most, across runs
   * (`QueryFactsOptions.bytes`, statewalker-fsm#348).
   */
  queryFactBytes?: number;
};

const MiB = 1024 * 1024;

/**
 * The profile for 128 MB objects: run-store reads of 1 MiB per query, 16 MiB of restore
 * checkpoints, bundles with a 16 MiB delta window, an 8 MiB delta cache, a 16 MiB base cache
 * when imported, and no delta search over 1 MiB (the run store's LFS threshold), and 20 MiB of facts
 * kept for history queries, as the folds estimate them (50,000 entries with small values).
 */
export const DURABLE_OBJECT_MEMORY_PROFILE = Object.freeze({
  wholeReadLimit: 1 * MiB,
  restoreCheckpointBytes: 16 * MiB,
  queryFactBytes: 20 * MiB,
  vcs: Object.freeze({
    deltaWindow: 16 * MiB,
    deltaCache: 8 * MiB,
    bigFileThreshold: 1 * MiB,
    resolvedBaseCache: 16 * MiB,
  }),
}) satisfies Required<DurableObjectMemoryProfile>;

/** The SQL run store's options under `memory`. */
export function sqlStoreOptions(memory: DurableObjectMemoryProfile): { wholeReadLimit?: number } {
  return memory.wholeReadLimit !== undefined ? { wholeReadLimit: memory.wholeReadLimit } : {};
}

/** The engine API's `queryFacts` under `memory`. */
export function queryFactsOptions(memory: DurableObjectMemoryProfile): { bytes?: number } {
  return memory.queryFactBytes !== undefined ? { bytes: memory.queryFactBytes } : {};
}

/** `createHistory`'s options under `memory`. */
export function historyMemoryOptions(memory: DurableObjectMemoryProfile): {
  restoreCheckpointBytes?: number;
} {
  return memory.restoreCheckpointBytes !== undefined
    ? { restoreCheckpointBytes: memory.restoreCheckpointBytes }
    : {};
}
