// Snapshot checkpoints of a restore at a stamp (statewalker-fsm#245), in memory only. A restore at
// a stamp folds each instance's log from the last run commit at or before it; a run writes a
// commit at most once a minute, so stepping back in a fast run folded hundreds of thousands of
// entries at every step. While a restore folds, it keeps each instance's state every `every`
// entries (its snapshot and the files it logged since the commit); a later restore from the same
// commit starts from the nearest checkpoint at or before its stamp. Logs only grow, so what was
// folded stays true; nothing is stored.
import type { WriteEntry } from "./entries.ts";
import type { SnapshotRecord } from "./records.ts";

/** An instance as a restore folded it from a commit up to `stamp`, its last entry folded. */
export type FoldPoint = {
  stamp: string;
  snapshot: SnapshotRecord;
  /** The instance's data files logged since the commit: their text, or null once removed. */
  files: Array<[string, string | null]>;
  /** The instance's shared writes logged since the commit, in order. */
  shared: WriteEntry[];
};

export type RestoreCheckpointsOptions = {
  /** Entries of an instance between two checkpoints (1,000). */
  every?: number;
  /** Commits whose checkpoints are kept, the ones restored from last (4). */
  commits?: number;
};

export type RestoreCheckpoints = {
  readonly every: number;
  /** A copy of the checkpoint of `instance` from `commit` nearest at or before `at`. */
  before(run: string, commit: string, instance: string, at: string): FoldPoint | undefined;
  /** The stamp of the furthest checkpoint of `instance` from `commit`. */
  furthest(run: string, commit: string, instance: string): string | undefined;
  /** Keeps a copy of `point`, past the furthest checkpoint of its instance. */
  add(run: string, commit: string, instance: string, point: FoldPoint): void;
  /** Forgets a run's checkpoints. */
  drop(run: string): void;
};

export const DEFAULT_RESTORE_CHECKPOINTS = 1_000;
const DEFAULT_COMMITS = 4;

export function restoreCheckpoints(options: RestoreCheckpointsOptions = {}): RestoreCheckpoints {
  const every = options.every ?? DEFAULT_RESTORE_CHECKPOINTS;
  const keep = options.commits ?? DEFAULT_COMMITS;
  /** By run and commit (the last used last), then by instance, in stamp order. */
  const kept = new Map<string, { run: string; instances: Map<string, FoldPoint[]> }>();
  const keyOf = (run: string, commit: string) => `${run}\u0000${commit}`;
  const pointsOf = (run: string, commit: string, instance: string, create: boolean) => {
    const key = keyOf(run, commit);
    let byCommit = kept.get(key);
    if (byCommit) {
      kept.delete(key);
      kept.set(key, byCommit);
    } else if (create) {
      byCommit = { run, instances: new Map() };
      kept.set(key, byCommit);
      while (kept.size > keep) kept.delete(kept.keys().next().value as string);
    } else return undefined;
    let points = byCommit.instances.get(instance);
    if (!points && create) {
      points = [];
      byCommit.instances.set(instance, points);
    }
    return points;
  };
  return {
    every,
    before(run, commit, instance, at) {
      const points = pointsOf(run, commit, instance, false);
      if (!points?.length) return undefined;
      // The last checkpoint at or before `at`.
      let lo = 0;
      let hi = points.length;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (points[mid].stamp <= at) lo = mid + 1;
        else hi = mid;
      }
      const point = points[lo - 1];
      return point && structuredClone(point);
    },
    furthest(run, commit, instance) {
      return pointsOf(run, commit, instance, false)?.at(-1)?.stamp;
    },
    add(run, commit, instance, point) {
      const points = pointsOf(run, commit, instance, true) as FoldPoint[];
      const last = points.at(-1);
      if (last && last.stamp >= point.stamp) return;
      points.push(structuredClone(point));
    },
    drop(run) {
      for (const [key, byCommit] of kept) if (byCommit.run === run) kept.delete(key);
    },
  };
}
