// History and Timeline: what a Debug session's panels project. History is the entries in the
// session's window; Timeline is the visits of states computed from the history (when each began
// and ended, how long it lasted), for the visits the window overlaps. Computed engine-side from
// the entries, never stored. Grouping at scale belongs to statewalker-root#664.
import type { HistoryEntry, HistoryPage } from "../history/index.ts";
import { stampTime } from "../history/index.ts";
import type { SessionWindow } from "./sessions.ts";

// A page of entries is the history module's (one definition).
export type { HistoryPage };

/** One visit of a state, as a bar of the timeline. */
export type TimelineVisit = {
  instance: string;
  state: string;
  visit: number;
  /** Its place in the active path (0: the process's root state). */
  depth: number;
  /** The stamp of the step that entered it, and its time (ms since the epoch). */
  from: string;
  start: number;
  /** The stamp of the entry that ended it, its time and the duration; absent while it is active. */
  to?: string;
  end?: number;
  duration?: number;
};

export type Timeline = {
  /** The stamps the window spans; absent when it holds no entry. */
  from?: string;
  to?: string;
  /** The visits the window overlaps, in the order they began (outer states first). */
  visits: TimelineVisit[];
};

const byStamp = (a: HistoryEntry, b: HistoryEntry) =>
  a.stamp < b.stamp ? -1 : a.stamp > b.stamp ? 1 : 0;

/** Visits in the order they began: by the entry that entered them, outer states first. */
const byStart = (a: TimelineVisit, b: TimelineVisit) =>
  a.from < b.from ? -1 : a.from > b.from ? 1 : a.depth - b.depth;

/** The entries a window shows, out of a run's entries ordered by stamp. */
export function windowOf(entries: HistoryEntry[], window: SessionWindow): HistoryPage {
  const limit = window.limit ?? Number.POSITIVE_INFINITY;
  if ("follow" in window && window.follow) {
    return { entries: entries.slice(Math.max(0, entries.length - limit)) };
  }
  const since = "since" in window ? window.since : undefined;
  const after = since === undefined ? entries : entries.filter((e) => e.stamp > since);
  if (after.length <= limit) return { entries: after };
  const page = after.slice(0, limit);
  return { entries: page, next: page[page.length - 1].stamp };
}

/**
 * Visits folded from entries in stamp order: each instance's open visits, by state, and every
 * visit in the order it began. Seeded with the visits open before the first entry, it continues
 * from there (the visit index's checkpoints, a window's timeline).
 */
export class VisitFold {
  /** Every visit seen, in the order they began (outer states first). */
  readonly visits: TimelineVisit[] = [];
  /** Each instance's active visits, by state. */
  private readonly active = new Map<string, Map<string, TimelineVisit>>();

  /**
   * Starts from `open`: visits active before the next entry (ordered as they began). Without
   * `keep`, ended visits are dropped as they end: only the active ones are held.
   */
  constructor(
    open: TimelineVisit[] = [],
    private readonly keep = true,
  ) {
    for (const visit of open) this.enter(visit);
  }

  private enter(visit: TimelineVisit) {
    this.openOf(visit.instance).set(visit.state, visit);
    if (this.keep) this.visits.push(visit);
  }

  private openOf(instance: string) {
    let open = this.active.get(instance);
    if (!open) {
      open = new Map();
      this.active.set(instance, open);
    }
    return open;
  }

  /** Copies of the visits active now, in the order they began. */
  open(): TimelineVisit[] {
    return [...this.active.values()]
      .flatMap((open) => [...open.values()])
      .map((v) => ({ ...v }))
      .sort(byStart);
  }

  add(entry: HistoryEntry) {
    const open = this.openOf(entry.instance);
    const close = (state: string) => {
      const visit = open.get(state);
      if (!visit) return;
      visit.to = entry.stamp;
      visit.end = stampTime(entry.stamp);
      visit.duration = visit.end - visit.start;
      open.delete(state);
    };
    if (entry.type === "step") {
      const to = new Set(entry.to);
      for (const state of [...open.keys()]) {
        if (!to.has(state) || state in entry.visits) close(state);
      }
      const entered = Object.keys(entry.visits).sort(
        (a, b) => entry.to.indexOf(a) - entry.to.indexOf(b),
      );
      for (const state of entered) {
        const visit: TimelineVisit = {
          instance: entry.instance,
          state,
          visit: entry.visits[state],
          depth: entry.to.indexOf(state),
          from: entry.stamp,
          start: stampTime(entry.stamp),
        };
        this.enter(visit);
      }
    } else if (entry.type === "end") {
      for (const state of [...open.keys()]) close(state);
    } else if (entry.type === "migrate") {
      // A migration (statewalker-root#663): a renamed or removed state's visit ends there; the
      // states of its new path not open yet begin there.
      const path = entry.snapshot.machine.path;
      for (const state of [...open.keys()]) if (!path.includes(state)) close(state);
      path.forEach((state, depth) => {
        if (open.has(state)) return;
        const visit: TimelineVisit = {
          instance: entry.instance,
          state,
          visit: entry.snapshot.visits[state] ?? 1,
          depth,
          from: entry.stamp,
          start: stampTime(entry.stamp),
        };
        this.enter(visit);
      });
    }
  }
}

/** Every visit of a run's entries (ordered by stamp): when each began and ended. */
export function visitsOf(entries: HistoryEntry[]): TimelineVisit[] {
  const fold = new VisitFold();
  for (const entry of [...entries].sort(byStamp)) fold.add(entry);
  return fold.visits;
}

/** The visits of `visits` a page's entries overlap. */
function overlapping(visits: TimelineVisit[], page: HistoryPage): Timeline {
  if (!page.entries.length) return { visits: [] };
  const from = page.entries[0].stamp;
  const to = page.entries[page.entries.length - 1].stamp;
  return {
    from,
    to,
    visits: visits.filter((v) => v.from <= to && (v.to === undefined || v.to > from)),
  };
}

/**
 * The timeline of a window from its own entries and the visits open before its first entry: what
 * {@link timelineOf} gives over the entries up to the window's last one. A visit still active at
 * the window's end has no end in it.
 */
export function windowTimeline(page: HistoryPage, open: TimelineVisit[]): Timeline {
  const seeded = open.map((v) => ({ ...v })).sort(byStart);
  const fold = new VisitFold(seeded);
  for (const entry of page.entries) fold.add(entry);
  return overlapping(fold.visits, page);
}

/** The timeline of a window: the visits of `entries` its entries overlap. */
export function timelineOf(entries: HistoryEntry[], page: HistoryPage): Timeline {
  if (!page.entries.length) return { visits: [] };
  return overlapping(visitsOf(entries), page);
}
