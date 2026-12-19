// Timers are observations of the clock (statewalker-root#693): a timer is the time `t` at which
// `reached(t)` becomes true for data the engine holds anyway: a visit's entry time (`after`, a
// leaf's `timeout`), a variable (`at`, which follows the variable when it changes), an open
// request's deadline, a cancel's grace period, and the wake-up times of a leaf's trigger. They are
// recomputed from that data whenever it changes and never stored; the host arms one alarm at the
// earliest (see engine.ts). A firing is an ordinary event through the gate.
import { ENGINE_EVENTS, type ProcessState, parseDuration } from "../definitions/index.ts";
import type { StateDataRecord } from "./context.ts";
import type { TriggerRecord } from "./trigger-records.ts";

/**
 * A pending timer, as computed now. `id` is unique in its instance: `<state>/after/<duration>`,
 * `<state>/at/<path>`, `<state>/timeout`, `<state>/ask/<request id>` (a request's deadline),
 * `<state>/cancel` (a cancelled run's grace period), `<state>/trigger` (a wake-up time of the
 * leaf's trigger: it evaluates the trigger again) or `<state>/step` (the earliest wait of the step
 * API in the state's handlers: it wakes the waits that came due). `event` is what its firing sends: a chart event
 * (`after`, `at`), `timedOut`, the request's `onExpiry` (`expire` or `default`), or `terminate`.
 */
export type Timer = { id: string; armingState: string; fireAt: number; event: string };

/** The event a leaf's timeout fires; unrouted, it is a failed step check. */
export const TIMED_OUT = ENGINE_EVENTS.timedOut;

/** What firing a timer does, read from its id. */
export type TimerKind = "after" | "at" | "timeout" | "ask" | "cancel" | "trigger" | "step";

export function timerKind(timer: Timer): TimerKind {
  const rest = timer.id.slice(timer.armingState.length + 1);
  const kind = rest.split("/", 1)[0];
  return kind as TimerKind;
}

/** The request id of a deadline timer. */
export const deadlineRequest = (timer: Timer) =>
  timer.id.slice(timer.armingState.length + "/ask/".length);

export const deadlineTimerId = (state: string, request: string) => `${state}/ask/${request}`;

/** The id of a leaf's timeout timer. */
export const timeoutTimerId = (state: string) => `${state}/timeout`;

/** Timers in firing order: by `fireAt`, then by id. */
export function byFireAt(a: Timer, b: Timer): number {
  return a.fireAt - b.fireAt || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
}

/** The value at a dotted path of `variables`. */
function readPath(variables: Record<string, unknown>, path: string): unknown {
  let value: unknown = variables;
  for (const part of path.split(".")) {
    if (typeof value !== "object" || value === null) return undefined;
    value = (value as Record<string, unknown>)[part];
  }
  return value;
}

/** A time from data: milliseconds since the epoch, or a date string `Date.parse` reads. */
function toTime(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const time = Date.parse(value);
    if (!Number.isNaN(time)) return time;
  }
  return undefined;
}

/**
 * The timers of a visit entered at `now`: its `after` and `at` timers and, for a leaf, its
 * `timeout`. An `at` path without a value has no timer; one whose value is not a time is a
 * problem (the visit fails its `timer` step check).
 */
export function stateTimers(
  config: ProcessState,
  now: number,
  variables: Record<string, unknown>,
  isLeaf: boolean,
): { timers: Timer[]; problems: string[] } {
  const timers: Timer[] = [];
  const problems: string[] = [];
  const key = config.key;
  for (const [duration, event] of Object.entries((config.after ?? {}) as Record<string, string>)) {
    const ms = parseDuration(duration);
    if (ms !== undefined) {
      timers.push({ id: `${key}/after/${duration}`, armingState: key, fireAt: now + ms, event });
    }
  }
  for (const [path, event] of Object.entries((config.at ?? {}) as Record<string, string>)) {
    const value = readPath(variables, path);
    if (value === undefined || value === null) continue;
    const fireAt = toTime(value);
    if (fireAt === undefined) {
      problems.push(`the at timer's ${path} is not a time: ${JSON.stringify(value)}`);
    } else timers.push({ id: `${key}/at/${path}`, armingState: key, fireAt, event });
  }
  const timeout = isLeaf ? parseDuration(config.timeout) : undefined;
  if (timeout !== undefined) {
    timers.push({
      id: timeoutTimerId(key),
      armingState: key,
      fireAt: now + timeout,
      event: TIMED_OUT,
    });
  }
  return { timers, problems };
}

/** The timer of an open request's deadline (its expiry or its default). */
export function requestTimers(records: Iterable<Readonly<StateDataRecord>>): Timer[] {
  const timers: Timer[] = [];
  for (const r of records) {
    if (r.type !== "request" || r.request.status !== "open" || r.request.deadline === undefined) {
      continue;
    }
    timers.push({
      id: deadlineTimerId(r.state, r.key),
      armingState: r.state,
      fireAt: r.request.deadline,
      event: r.request.onExpiry ?? "expire",
    });
  }
  return timers;
}

/** The end of a cancel's grace period: a `cancel` timer of the root state. */
export const graceTimer = (rootState: string, until: number): Timer => ({
  id: `${rootState}/cancel`,
  armingState: rootState,
  fireAt: until,
  event: "terminate",
});

/** A wake-up time of a leaf's trigger: when due, the trigger is evaluated again. */
export const triggerWakeTimer = (record: TriggerRecord, fireAt: number): Timer => ({
  id: `${record.state}/trigger`,
  armingState: record.state,
  fireAt,
  event: "",
});

/** The earliest wait of the step API in a state's handlers (a sleep, a retry's delay, a timeout). */
export const stepWakeTimer = (state: string, fireAt: number): Timer => ({
  id: `${state}/step`,
  armingState: state,
  fireAt,
  event: "",
});
