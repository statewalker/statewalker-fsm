// A scenario driven one event at a time, as a Durable Object drives a run (statewalker-fsm#295):
// the object's engine commits at most one slice per event (`EVENT_SLICE`, durable-object/slice.ts)
// and goes on at its next event (its alarm). The workerd sweep's object starts the harness's
// scenario at its first request, under its engines' pacer, and each request of the host is one
// event: it begins a slice (`SWEEP_SLICE` by default) and ends once the slice is spent or the
// scenario ended. The host
// measures each request's CPU time apart.
import { Pacer, type Slice } from "../../../src/core/index.ts";
import { EVENT_SLICE } from "../../../src/durable-object/index.ts";

/**
 * The slice of an event in the sweep: an object's (`EVENT_SLICE`) by commits only. In production
 * workerd's clock stops during CPU work, so only the commit count ends a slice of pure CPU; local
 * workerd's clock advances, and its time bound would end each event early, understating what one
 * event costs (statewalker-fsm#295, the gate's finding on #331).
 */
export const SWEEP_SLICE: Slice = { commits: EVENT_SLICE.commits, ms: Number.POSITIVE_INFINITY };

/** What an event ended with: its slice spent, the scenario going on; or the scenario's end. */
export type EventOutcome<T> = { done: false } | { done: true; value: T };

export type ScenarioEvents<T> = {
  /** Runs the next event: the first starts the scenario. Rejects with the scenario's error. */
  next(): Promise<EventOutcome<T>>;
};

/** Drives `scenario` one event at a time: its engines take `pacer`, whose slices are the events'. */
export function eventsOf<T>(
  slice: Slice = SWEEP_SLICE,
  scenario: (pacer: Pacer) => Promise<T>,
): ScenarioEvents<T> {
  let spent: (() => void) | undefined;
  const pacer = new Pacer(slice, { onSpent: () => spent?.() });
  let running: Promise<EventOutcome<T>> | undefined;
  let ended = false;
  return {
    next() {
      if (ended) return Promise.reject(new Error("the scenario has ended: no more events"));
      const sliceSpent = new Promise<EventOutcome<T>>((resolve) => {
        spent = () => resolve({ done: false });
      });
      if (running) pacer.begin();
      running ??= scenario(pacer).then(
        (value) => {
          ended = true;
          return { done: true, value } as const;
        },
        (error: unknown) => {
          ended = true;
          throw error;
        },
      );
      return Promise.race([running, sliceSpent]);
    },
  };
}
