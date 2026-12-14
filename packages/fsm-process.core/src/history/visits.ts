// The visits of states, folded from a run's history (statewalker-fsm#235, #246): a visit begins
// at the step that entered its state and ends at the entry that left it. The debugger's timeline
// draws them; the history keeps each instance's open visits at every run commit
// (visit-checkpoints.ts) so a first open folds from there, not from the instance's first entry.

import { stampTime } from "../core/index.ts";
import type { HistoryEntry } from "./entries.ts";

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

/** Visits in the order they began: by the entry that entered them, outer states first. */
export const byStart = (a: TimelineVisit, b: TimelineVisit) =>
  a.from < b.from ? -1 : a.from > b.from ? 1 : a.depth - b.depth;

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

  /** Copies of the visits active now in `instance`, in the order they began. */
  openIn(instance: string): TimelineVisit[] {
    return [...(this.active.get(instance)?.values() ?? [])].map((v) => ({ ...v })).sort(byStart);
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
