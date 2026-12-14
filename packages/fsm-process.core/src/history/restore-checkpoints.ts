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
  /**
   * The instance's data files logged since the commit: their text, or null once removed. Given to
   * `add`, only the files changed since the restore's start (or its previous checkpoint) are
   * needed; `before` gives them all.
   */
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
  /** Keeps `point`, past the furthest checkpoint of its instance. */
  add(run: string, commit: string, instance: string, point: FoldPoint): void;
  /** What is kept: checkpoints, shared writes and file versions (each kept once). */
  stats(): { points: number; sharedWrites: number; files: number };
};

export const DEFAULT_RESTORE_CHECKPOINTS = 1_000;
const DEFAULT_COMMITS = 4;

/** A checkpoint as kept: its files as the changes since the one before, its shared writes as a count. */
type Kept = {
  stamp: string;
  snapshot: SnapshotRecord;
  changes: Array<[string, string | null]>;
  shared: number;
};

/** One instance's checkpoints from one commit, and its shared writes once. */
type Track = { points: Kept[]; shared: WriteEntry[] };

export function restoreCheckpoints(options: RestoreCheckpointsOptions = {}): RestoreCheckpoints {
  const every = options.every ?? DEFAULT_RESTORE_CHECKPOINTS;
  const keep = options.commits ?? DEFAULT_COMMITS;
  /** By run and commit (the last used last), then by instance. */
  const kept = new Map<string, Map<string, Track>>();
  const keyOf = (run: string, commit: string) => `${run}\u0000${commit}`;
  const trackOf = (run: string, commit: string, instance: string, create: boolean) => {
    const key = keyOf(run, commit);
    let byCommit = kept.get(key);
    if (byCommit) {
      kept.delete(key);
      kept.set(key, byCommit);
    } else if (create) {
      byCommit = new Map();
      kept.set(key, byCommit);
      while (kept.size > keep) kept.delete(kept.keys().next().value as string);
    } else return undefined;
    let track = byCommit.get(instance);
    if (!track && create) {
      track = { points: [], shared: [] };
      byCommit.set(instance, track);
    }
    return track;
  };
  return {
    every,
    before(run, commit, instance, at) {
      const track = trackOf(run, commit, instance, false);
      if (!track?.points.length) return undefined;
      const { points } = track;
      // The last checkpoint at or before `at`.
      let lo = 0;
      let hi = points.length;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (points[mid].stamp <= at) lo = mid + 1;
        else hi = mid;
      }
      if (lo === 0) return undefined;
      const files = new Map<string, string | null>();
      for (let i = 0; i < lo; i++)
        for (const [path, content] of points[i].changes) files.set(path, content);
      const point = points[lo - 1];
      return {
        stamp: point.stamp,
        snapshot: structuredClone(point.snapshot),
        files: [...files],
        // Entries are never changed by a restore: shared, not copied.
        shared: track.shared.slice(0, point.shared),
      };
    },
    furthest(run, commit, instance) {
      return trackOf(run, commit, instance, false)?.points.at(-1)?.stamp;
    },
    add(run, commit, instance, point) {
      const track = trackOf(run, commit, instance, true) as Track;
      const last = track.points.at(-1);
      if (last && last.stamp >= point.stamp) return;
      // A later restore folds the same log: its shared writes extend what is kept.
      for (let i = track.shared.length; i < point.shared.length; i++)
        track.shared.push(point.shared[i]);
      track.points.push({
        stamp: point.stamp,
        snapshot: structuredClone(point.snapshot),
        changes: point.files.map(([path, content]) => [path, content]),
        shared: point.shared.length,
      });
    },
    stats() {
      let points = 0;
      let sharedWrites = 0;
      let files = 0;
      for (const byCommit of kept.values()) {
        for (const track of byCommit.values()) {
          points += track.points.length;
          sharedWrites += track.shared.length;
          for (const p of track.points) files += p.changes.length;
        }
      }
      return { points, sharedWrites, files };
    },
  };
}
