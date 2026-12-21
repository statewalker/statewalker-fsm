// Timers as a chart declares them: `after` (durations from the state's entry), `at` (dates held in
// the instance's variables) and a leaf's `timeout`. The engine arms them when the state is entered
// and drops them when it exits (see core/timers.ts).
import type { ProcessState } from "./types.ts";

const UNITS: Record<string, number> = {
  ms: 1,
  s: 1_000,
  m: 60_000,
  h: 3_600_000,
  d: 86_400_000,
};
const DURATION = /^(?:\d+(?:ms|s|m|h|d))+$/;
const PART = /(\d+)(ms|s|m|h|d)/g;
const VARIABLE_PATH = /^[A-Za-z_$][\w$-]*(?:\.[A-Za-z_$][\w$-]*)*$/;

/** A duration as milliseconds (`30s`, `5m`, `1h30m`, `500ms`, `2d`); undefined when it is not one. */
export function parseDuration(text: unknown): number | undefined {
  if (typeof text !== "string" || !DURATION.test(text)) return undefined;
  let ms = 0;
  for (const [, amount, unit] of text.matchAll(PART)) ms += Number(amount) * UNITS[unit];
  return ms > 0 ? ms : undefined;
}

export const durationHint = "(like 30s, 5m, 1h30m)";

/** The longest time a timer waits: `setTimeout` and `AbortSignal.timeout` take up to 2^31-1 ms. */
export const MAX_TIMER_MS = 2_147_483_647;

/** The longest agent timeout ({@link MAX_TIMER_MS}). */
export const MAX_AGENT_TIMEOUT_MS = MAX_TIMER_MS;

/**
 * A time limit as milliseconds: a whole number of milliseconds, or a duration as a leaf's
 * `timeout` and `after` take it (`10m`), up to {@link MAX_TIMER_MS} (about 24 days); undefined
 * when it is neither. The one parser of an agent block's `timeout` (rule A5, #438) and of a
 * manifest's time limits (`exitTimeout`, `stepWall`, `stepCpu`; statewalker-fsm#190).
 */
export function timeLimitMs(value: unknown): number | undefined {
  const ms = typeof value === "number" ? value : parseDuration(value);
  return ms !== undefined && Number.isInteger(ms) && ms > 0 && ms <= MAX_TIMER_MS ? ms : undefined;
}

/** What {@link timeLimitMs} takes, in words: the end of a problem's message. */
export const timeLimitHint = `a whole number of milliseconds or a duration ${durationHint}, up to about 24 days (${MAX_TIMER_MS} ms)`;

/** An agent block's `timeout` as milliseconds ({@link timeLimitMs}); undefined when malformed. */
export const agentTimeoutMs = timeLimitMs;

/** Why an agent block's `timeout` is malformed (rule A5); undefined when it is absent or fine. */
export function agentTimeoutProblem(value: unknown): string | undefined {
  if (value === undefined || agentTimeoutMs(value) !== undefined) return undefined;
  return `agent.timeout: ${JSON.stringify(value)} is not a duration ${durationHint} or a whole number of milliseconds, up to about 24 days (${MAX_AGENT_TIMEOUT_MS} ms)`;
}

/** Whether `path` names a value in an instance's variables (`dueAt`, `order.dueAt`). */
export const isVariablePath = (path: string) => VARIABLE_PATH.test(path);

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/**
 * Why a state's timers are malformed (rule T1): `after` maps durations to events, `at` maps paths
 * in the instance's variables to events, both events declared by the state or an ancestor; only a
 * leaf has a `timeout`, a duration.
 */
export function timerProblems(
  state: ProcessState,
  ancestors: ProcessState[],
  isLeaf: boolean,
): string[] {
  const problems: string[] = [];
  const declared = (event: unknown) =>
    typeof event === "string" && [state, ...ancestors].some((s) => s.events && event in s.events);
  const checkEvent = (where: string, event: unknown) => {
    if (!declared(event)) {
      problems.push(
        `${where}: the event ${JSON.stringify(event)} is not declared by ${state.key} or its ancestors`,
      );
    }
  };
  if (state.after !== undefined) {
    if (!isObject(state.after)) problems.push("after: maps durations to events");
    else {
      for (const [duration, event] of Object.entries(state.after)) {
        if (parseDuration(duration) === undefined) {
          problems.push(`after: ${JSON.stringify(duration)} is not a duration ${durationHint}`);
        } else checkEvent(`after ${JSON.stringify(duration)}`, event);
      }
    }
  }
  if (state.at !== undefined) {
    if (!isObject(state.at)) problems.push("at: maps paths in the instance's variables to events");
    else {
      for (const [path, event] of Object.entries(state.at)) {
        if (!isVariablePath(path)) {
          problems.push(
            `at: ${JSON.stringify(path)} is not a path in the instance's variables (like order.dueAt)`,
          );
        } else checkEvent(`at ${JSON.stringify(path)}`, event);
      }
    }
  }
  if (state.timeout !== undefined) {
    if (!isLeaf) problems.push("timeout: only a leaf has a timeout");
    else if (parseDuration(state.timeout) === undefined) {
      problems.push(`timeout: ${JSON.stringify(state.timeout)} is not a duration ${durationHint}`);
    }
  }
  return problems;
}
