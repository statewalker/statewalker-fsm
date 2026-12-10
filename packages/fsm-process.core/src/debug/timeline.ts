// History and Timeline: what a Debug session's panels project. History is the entries in the
// session's window; Timeline is the visits of states computed from the history (when each began
// and ended, how long it lasted), for the visits the window overlaps. Computed engine-side from
// the entries, never stored. Grouping at scale belongs to statewalker-root#664.
import type { HistoryEntry } from "../history/index.ts";
import { stampTime } from "../history/index.ts";
import type { SessionWindow } from "./sessions.ts";

export type HistoryPage = {
  /** The entries of every instance (or the one asked), ordered by stamp. */
  entries: HistoryEntry[];
  /** The stamp to read on from, when the limit cut the page. */
  next?: string;
};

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

/** Every visit of a run's entries (ordered by stamp): when each began and ended. */
export function visitsOf(entries: HistoryEntry[]): TimelineVisit[] {
  const visits: TimelineVisit[] = [];
  /** Each instance's active visits, by state. */
  const active = new Map<string, Map<string, TimelineVisit>>();
  const close = (open: Map<string, TimelineVisit>, state: string, entry: HistoryEntry) => {
    const visit = open.get(state);
    if (!visit) return;
    visit.to = entry.stamp;
    visit.end = stampTime(entry.stamp);
    visit.duration = visit.end - visit.start;
    open.delete(state);
  };
  for (const entry of [...entries].sort(byStamp)) {
    let open = active.get(entry.instance);
    if (!open) {
      open = new Map();
      active.set(entry.instance, open);
    }
    if (entry.type === "step") {
      const to = new Set(entry.to);
      for (const state of [...open.keys()]) {
        if (!to.has(state) || state in entry.visits) close(open, state, entry);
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
        open.set(state, visit);
        visits.push(visit);
      }
    } else if (entry.type === "end") {
      for (const state of [...open.keys()]) close(open, state, entry);
    } else if (entry.type === "migrate") {
      // A migration (statewalker-root#663): a renamed or removed state's visit ends there; the
      // states of its new path not open yet begin there.
      const path = entry.snapshot.machine.path;
      for (const state of [...open.keys()]) if (!path.includes(state)) close(open, state, entry);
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
        open.set(state, visit);
        visits.push(visit);
      });
    }
  }
  return visits;
}

/** The timeline of a window: the visits of `entries` its entries overlap. */
export function timelineOf(entries: HistoryEntry[], page: HistoryPage): Timeline {
  if (!page.entries.length) return { visits: [] };
  const from = page.entries[0].stamp;
  const to = page.entries[page.entries.length - 1].stamp;
  const visits = visitsOf(entries).filter(
    (v) => v.from <= to && (v.to === undefined || v.to > from),
  );
  return { from, to, visits };
}
