// The slice of a Durable Object's event (statewalker-fsm#226): an object's engine commits at most
// one slice per event, so a long run spreads over events instead of carrying all its CPU in the
// event that started it (workerd: 30 s of CPU per event by default). Once a slice is spent the
// run waits, the object asks for its alarm now, and the alarm's event begins the next slice: a
// run goes on across events, and an object loaded again in between (evicted) resumes it from its
// storage. The one setting of how much an event carries: `EVENT_SLICE`.
import { Pacer, type Slice } from "../core/index.ts";
import type { AlarmClock } from "./clock.ts";

/**
 * How much of a run one event carries: whichever comes first. On workerd time passes only across
 * I/O, so the commit count is what bounds a slice of pure CPU in production: 1,000 commits is
 * about 11 s of CPU for the scale scenario's longest visits (20 file writes each), within the 30 s
 * of an event with room for its handlers' other work.
 */
export const EVENT_SLICE: Slice = { commits: 1_000, ms: 10_000 };

/** The pacer of an object's engine: a spent slice asks for the next event (the object's alarm). */
export function eventPacer(clock: AlarmClock, slice: Slice = EVENT_SLICE): Pacer {
  return new Pacer(slice, { onSpent: () => clock.wakeSoon() });
}
