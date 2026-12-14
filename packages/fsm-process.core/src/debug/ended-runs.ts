// What the debugger computes from a run that ended (statewalker-fsm#236): its instances restored
// at its end or at a cursor, its history windows, its timelines. A refresh asks for each of them,
// and an expand or a pick refreshes. A run that ended does not change, so each is computed once and
// kept in memory, keyed by the run's last commit, for the things asked for last. A run still
// running is computed each time. What is kept is shared: callers never change it (the engine API
// hands out copies).
import type { InstanceSnapshot, RunFiles } from "../core/index.ts";
import { type History, readIndexEntry } from "../history/index.ts";

export type EndedRunsOptions = {
  /** Results kept, the ones asked for last (32). */
  keep?: number;
  /**
   * Whether an engine still advances the run: its children may outlive its root, which the run
   * index then already shows ended. Such a run is computed every time.
   */
  live?: (run: string) => boolean;
};

export type EndedRuns = {
  /**
   * `compute()` for an ended run in the run store, once per `key` and the run's last commit;
   * every time for a run that is running or still live (or archived, or unknown).
   */
  memo<T>(run: string, key: string, compute: () => Promise<T>): Promise<T>;
  /** Forgets what was kept of a run. */
  drop(run: string): void;
};

const DEFAULT_KEEP = 32;

export function createEndedRuns(files: RunFiles, options: EndedRunsOptions = {}): EndedRuns {
  const keep = options.keep ?? DEFAULT_KEEP;
  const live = options.live ?? (() => false);
  /** By run, key and last commit; the last used last. */
  const kept = new Map<string, { run: string; value: Promise<unknown> }>();
  return {
    async memo<T>(run: string, key: string, compute: () => Promise<T>): Promise<T> {
      const entry = await readIndexEntry(files, run);
      if (!entry || entry.status === "running" || entry.archived || live(run)) return compute();
      const id = JSON.stringify([run, key, entry.commit]);
      let hit = kept.get(id);
      if (hit) kept.delete(id);
      else {
        const value = compute();
        hit = { run, value };
        // A failure is not kept: the next ask tries again.
        value.catch(() => {
          if (kept.get(id)?.value === value) kept.delete(id);
        });
      }
      kept.set(id, hit);
      while (kept.size > keep) kept.delete(kept.keys().next().value as string);
      return hit.value as Promise<T>;
    },
    drop(run) {
      for (const [id, hit] of kept) if (hit.run === run) kept.delete(id);
    },
  };
}

/** A run's instances at a stamp (or its last entry), and the last entry folded in. */
export type RestoredRun = { instances: InstanceSnapshot[]; stamp: string };

/** The run at `at` (at its last entry when absent), restored once when it ended. */
export type RestoredRuns = (run: string, at?: string) => Promise<RestoredRun>;

export function restoredRuns(history: Pick<History, "restore">, ended: EndedRuns): RestoredRuns {
  return (run, at) =>
    ended.memo(run, JSON.stringify(["restore", at ?? null]), async () => {
      const state = await history.restore(run, at);
      return {
        instances: state.instances.map(({ stamp: _, ...instance }) => instance as InstanceSnapshot),
        stamp: state.stamp,
      };
    });
}
