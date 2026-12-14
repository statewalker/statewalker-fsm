// History and Timeline: what a Debug session's panels project. History is the entries in the
// session's window; Timeline is the visits of states computed from the history (when each began
// and ended, how long it lasted), for the visits the window overlaps. Computed engine-side from
// the entries, never stored. Grouping at scale belongs to statewalker-root#664.
import type { HistoryEntry, HistoryPage, TimelineVisit } from "../history/index.ts";
import { byStart, stampTime, VisitFold } from "../history/index.ts";
import type { SessionWindow } from "./sessions.ts";

// A page of entries is the history module's (one definition), and so are a state's visits and
// their fold (history/visits.ts: the history keeps them at each run commit, statewalker-fsm#246).
export type { HistoryPage, TimelineVisit };
export { VisitFold };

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
