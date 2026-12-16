// Snapshot checkpoints of a restore at a stamp (statewalker-fsm#245), in memory only. A restore at
// a stamp folds each instance's log from the last run commit at or before it; a run writes a
// commit at most once a minute, so stepping back in a fast run folded hundreds of thousands of
// entries at every step. While a restore folds, it keeps each instance's state every `every`
// entries (its snapshot and the files it logged since the commit); a later restore from the same
// commit starts from the nearest checkpoint at or before its stamp. Logs only grow, so what was
// folded stays true; nothing is stored.
//
// A byte budget (`bytes`, statewalker-fsm#412) bounds them beside the count of commits: sizes are
// estimated (two bytes per character of a snapshot's JSON, a file's path and text, a shared
// write's JSON). The least recently used commits go first; when the commit being folded alone
// fills the budget, the instance's checkpoint is refused and none of its later ones from that
// commit is kept (each holds only the changes since the one before; a later restore folds further
// from the last one kept, which gives the same state).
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
  /** Estimated bytes the checkpoints may hold, all commits together (no limit). */
  bytes?: number;
};

export type RestoreCheckpoints = {
  readonly every: number;
  /** A copy of the checkpoint of `instance` from `commit` nearest at or before `at`. */
  before(run: string, commit: string, instance: string, at: string): FoldPoint | undefined;
  /** The stamp of the furthest checkpoint of `instance` from `commit`. */
  furthest(run: string, commit: string, instance: string): string | undefined;
  /** Keeps `point`, past the furthest checkpoint of its instance. */
  /**
   * `after`: the stamp of the checkpoint the caller's `point.files` are the changes since (what
   * `furthest` gave, then the stamp it last added; null for none). When the instance's last kept
   * checkpoint is another one (one was refused, or the commit's checkpoints were dropped
   * meanwhile), the point misses changes and is not kept, nor any later one of the instance from
   * that commit. Left out, nothing is checked.
   */
  add(run: string, commit: string, instance: string, point: FoldPoint, after?: string | null): void;
  /** What is kept: checkpoints, shared writes and file versions (each kept once). */
  stats(): { points: number; sharedWrites: number; files: number };
  /** The estimated bytes kept (what `bytes` bounds; 0 without a budget, which estimates nothing). */
  bytes(): number;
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

/**
 * One instance's checkpoints from one commit, and its shared writes once. `closed` once the budget
 * refused one of its checkpoints: a checkpoint holds only the changes since the one before, so a
 * later one, missing the refused one's changes, is never kept.
 */
type Track = { points: Kept[]; shared: WriteEntry[]; closed?: boolean };

/** One commit's tracks, by instance, and their estimated bytes. */
type CommitTracks = { tracks: Map<string, Track>; bytes: number };

/** Estimated bytes of a value kept as JSON-like data: two per character, plus some overhead. */
const OVERHEAD = 64;
const jsonBytes = (value: unknown) => 2 * (JSON.stringify(value)?.length ?? 0) + OVERHEAD;
const fileBytes = ([path, content]: [string, string | null]) =>
  2 * (path.length + (content?.length ?? 0)) + OVERHEAD;

export function restoreCheckpoints(options: RestoreCheckpointsOptions = {}): RestoreCheckpoints {
  const every = options.every ?? DEFAULT_RESTORE_CHECKPOINTS;
  const keep = options.commits ?? DEFAULT_COMMITS;
  const budget = options.bytes ?? Number.POSITIVE_INFINITY;
  /** By run and commit (the last used last), then by instance. */
  const kept = new Map<string, CommitTracks>();
  let total = 0;
  const keyOf = (run: string, commit: string) => `${run}\u0000${commit}`;
  const drop = (key: string) => {
    const byCommit = kept.get(key);
    if (!byCommit) return;
    total -= byCommit.bytes;
    kept.delete(key);
  };
  const commitOf = (run: string, commit: string, create: boolean) => {
    const key = keyOf(run, commit);
    let byCommit = kept.get(key);
    if (byCommit) {
      kept.delete(key);
      kept.set(key, byCommit);
    } else if (create) {
      byCommit = { tracks: new Map(), bytes: 0 };
      kept.set(key, byCommit);
      while (kept.size > keep) drop(kept.keys().next().value as string);
    }
    return byCommit;
  };
  const trackOf = (run: string, commit: string, instance: string, create: boolean) => {
    const byCommit = commitOf(run, commit, create);
    if (!byCommit) return undefined;
    let track = byCommit.tracks.get(instance);
    if (!track && create) {
      track = { points: [], shared: [] };
      byCommit.tracks.set(instance, track);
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
    add(run, commit, instance, point, after) {
      const track = trackOf(run, commit, instance, true) as Track;
      const byCommit = kept.get(keyOf(run, commit)) as CommitTracks;
      const last = track.points.at(-1);
      if (track.closed || (last && last.stamp >= point.stamp)) return;
      if (after !== undefined && (last?.stamp ?? null) !== after) {
        track.closed = true;
        return;
      }
      if (budget !== Number.POSITIVE_INFINITY) {
        let cost = jsonBytes(point.snapshot);
        for (const file of point.files) cost += fileBytes(file);
        for (let i = track.shared.length; i < point.shared.length; i++)
          cost += jsonBytes(point.shared[i]);
        // The least recently used commits go first; this one (the last used) stays.
        for (const key of kept.keys()) {
          if (total + cost <= budget || kept.get(key) === byCommit) break;
          drop(key);
        }
        // Alone over the budget: no more checkpoints of this instance from this commit.
        if (total + cost > budget) {
          track.closed = true;
          return;
        }
        total += cost;
        byCommit.bytes += cost;
      }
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
        for (const track of byCommit.tracks.values()) {
          points += track.points.length;
          sharedWrites += track.shared.length;
          for (const p of track.points) files += p.changes.length;
        }
      }
      return { points, sharedWrites, files };
    },
    bytes() {
      return total;
    },
  };
}
