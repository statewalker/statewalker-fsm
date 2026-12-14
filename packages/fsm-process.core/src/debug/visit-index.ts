// The visit index (statewalker-fsm#235): the visits open in an instance just before a stamp, which
// a window's timeline starts from. Folding an instance's log from its first entry on each refresh
// reads the whole history; the index folds each instance once, as far as asked, and keeps a
// checkpoint of its open visits every `every` entries, so a later question reads from the nearest
// checkpoint. Logs only grow, so what is folded stays true; a live instance is folded on from
// where it was left. In memory only, per engine API, for the runs looked at last.
import type { History, HistoryEntry, VisitCheckpoint } from "../history/index.ts";
import { type TimelineVisit, VisitFold } from "./timeline.ts";

export type VisitIndexOptions = {
  /** Entries between two checkpoints of an instance's open visits (1,000). */
  every?: number;
  /** Runs kept, the ones asked about last (16). */
  runs?: number;
};

export type VisitIndex = {
  /** The visits open in `instance` once every entry before `stamp` is folded, as they began. */
  openBefore(run: string, instance: string, stamp: string): Promise<TimelineVisit[]>;
  /** The process `instance` runs, from its `start` entry; undefined when it has none. */
  processOf(run: string, instance: string): Promise<string | undefined>;
  /** Forgets a run (it changed in a way logs do not grow: removed, archived). */
  drop(run: string): void;
};

type Checkpoint = { stamp: string; open: TimelineVisit[] };

/** One instance's fold. */
type Track = {
  /** Its open visits every `every` entries, in stamp order. */
  checkpoints: Checkpoint[];
  /** The fold as far as it went: the last entry folded, and the entries since a checkpoint. */
  fold: VisitFold;
  folded?: string;
  since: number;
  /** The stamp of an entry known to follow `folded`: nothing to read before it. */
  after?: string;
  /** Its `end` entry's stamp, once folded. */
  ended?: string;
  /** Its process, from its `start` entry; null once known to have none. */
  process?: string | null;
  /** The questions on it, one at a time: two folds of one track never interleave. */
  busy: Promise<unknown>;
  /** Whether it starts with the checkpoints the run's commits kept. */
  seeded?: boolean;
};

const DEFAULT_EVERY = 1_000;
const DEFAULT_RUNS = 16;

export function createVisitIndex(
  history: Pick<History, "entries"> & Partial<Pick<History, "visitCheckpoints">>,
  options: VisitIndexOptions = {},
): VisitIndex {
  const every = options.every ?? DEFAULT_EVERY;
  const keep = options.runs ?? DEFAULT_RUNS;
  const runs = new Map<string, Map<string, Track>>();
  /**
   * The visit checkpoints the run's commits kept (#246), read once per run while it is kept: a
   * track starts with them, and folds from the last one before a question instead of its first
   * entry.
   */
  const stored = new Map<string, Promise<Map<string, VisitCheckpoint[]>>>();
  const storedOf = (run: string) => {
    let read = stored.get(run);
    if (!read) {
      read = history.visitCheckpoints
        ? history.visitCheckpoints(run).catch(() => new Map<string, VisitCheckpoint[]>())
        : Promise.resolve(new Map<string, VisitCheckpoint[]>());
      stored.set(run, read);
    }
    return read;
  };

  const trackOf = (run: string, instance: string): Track => {
    let tracks = runs.get(run);
    if (tracks) runs.delete(run);
    else tracks = new Map();
    // Most recently used last: the first ones are dropped past `keep`.
    runs.set(run, tracks);
    while (runs.size > keep) {
      const dropped = runs.keys().next().value as string;
      runs.delete(dropped);
      stored.delete(dropped);
    }
    let track = tracks.get(instance);
    if (!track) {
      track = {
        checkpoints: [],
        fold: new VisitFold([], false),
        since: 0,
        busy: Promise.resolve(),
      };
      tracks.set(instance, track);
    }
    return track;
  };

  /** Starts `track` with the checkpoints the run's commits kept, once. */
  async function seed(run: string, instance: string, track: Track) {
    if (track.seeded) return;
    track.seeded = true;
    const kept = (await storedOf(run)).get(instance) ?? [];
    if (kept.length) {
      const known = track.checkpoints;
      track.checkpoints = [...kept.map((c) => ({ stamp: c.stamp, open: c.open })), ...known].sort(
        (a, b) => (a.stamp < b.stamp ? -1 : a.stamp > b.stamp ? 1 : 0),
      );
    }
  }

  /** Moves `track`'s fold to the last checkpoint before `stamp`, when it lies past the fold. */
  function jump(track: Track, stamp: string) {
    let point: Checkpoint | undefined;
    for (const c of track.checkpoints) {
      if (c.stamp >= stamp) break;
      point = c;
    }
    if (!point || (track.folded !== undefined && point.stamp <= track.folded)) return;
    track.fold = new VisitFold(
      point.open.map((v) => ({ ...v })),
      false,
    );
    track.folded = point.stamp;
    track.since = 0;
    track.after = undefined;
  }

  /** Folds `track` on through every entry before `stamp`, keeping checkpoints. */
  async function foldOn(run: string, instance: string, track: Track, stamp: string) {
    if (track.ended !== undefined) return;
    await seed(run, instance, track);
    jump(track, stamp);
    if (track.after !== undefined && track.after >= stamp) return;
    const entries = history.entries(run, instance, track.folded)[Symbol.asyncIterator]();
    try {
      for (let step = await entries.next(); !step.done; step = await entries.next()) {
        const entry = step.value;
        if (entry.stamp >= stamp) {
          track.after = entry.stamp;
          return;
        }
        add(track, entry);
      }
      track.after = undefined;
    } finally {
      await entries.return?.();
    }
  }

  function add(track: Track, entry: HistoryEntry) {
    // Its process, from its first entry (a fold that jumped to a checkpoint never sees it).
    if (track.process === undefined && track.folded === undefined) {
      track.process = entry.type === "start" ? entry.process : null;
    }
    track.fold.add(entry);
    track.folded = entry.stamp;
    if (entry.type === "end") track.ended = entry.stamp;
    if (++track.since >= every) {
      // Kept in stamp order: past the checkpoints a commit kept, they are already there.
      const last = track.checkpoints.at(-1);
      if (!last || last.stamp < entry.stamp) {
        track.checkpoints.push({ stamp: entry.stamp, open: track.fold.open() });
      }
      track.since = 0;
    }
  }

  /** The open visits before `stamp` from the checkpoint nearest before it: nothing is kept. */
  async function fromCheckpoint(run: string, instance: string, track: Track, stamp: string) {
    const { checkpoints } = track;
    let lo = 0;
    let hi = checkpoints.length;
    // The first checkpoint at or after `stamp`; the one before it is the nearest.
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (checkpoints[mid].stamp < stamp) lo = mid + 1;
      else hi = mid;
    }
    const start = checkpoints[lo - 1];
    const fold = new VisitFold(start?.open.map((v) => ({ ...v })) ?? [], false);
    for await (const entry of history.entries(run, instance, start?.stamp)) {
      if (entry.stamp >= stamp) break;
      fold.add(entry);
    }
    return fold.open();
  }

  /** Runs `work` on `track` once the questions before it on the track are answered. */
  function serial<T>(track: Track, work: () => Promise<T>): Promise<T> {
    const next = track.busy.then(work);
    track.busy = next.catch(() => {});
    return next;
  }

  return {
    openBefore(run, instance, stamp) {
      const track = trackOf(run, instance);
      return serial(track, () => openOn(run, instance, track, stamp));
    },
    processOf(run, instance) {
      const track = trackOf(run, instance);
      return serial(track, () => processOn(run, instance, track));
    },
    drop(run) {
      runs.delete(run);
      stored.delete(run);
    },
  };

  async function openOn(run: string, instance: string, track: Track, stamp: string) {
    if (track.ended !== undefined && track.ended < stamp) return [];
    await seed(run, instance, track);
    if (track.folded === undefined || track.folded < stamp) {
      await foldOn(run, instance, track, stamp);
      if (track.ended !== undefined && track.ended < stamp) return [];
      return track.fold.open();
    }
    return fromCheckpoint(run, instance, track, stamp);
  }

  async function processOn(run: string, instance: string, track: Track) {
    if (track.process === undefined) {
      for await (const entry of history.entries(run, instance)) {
        track.process = entry.type === "start" ? entry.process : null;
        break;
      }
    }
    return track.process ?? undefined;
  }
}
