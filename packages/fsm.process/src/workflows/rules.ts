// The rules of Cloudflare Workflows' step API that every engine of it must apply the same way:
// durations, the step config and its defaults, backoff, the errors and their texts, instance ids.
//
// Ported from workerd's open-source engine, src/workerd/server/workflows/workflows.js at
// v1.20261207.1 (Copyright (c) 2026 Cloudflare, Inc., Apache-2.0,
// https://opensource.org/licenses/Apache-2.0); "W:<lines>" cites that file. Kept to its behaviour
// and its messages, so that workflow code observes the same thing on both engines.
import type {
  WorkflowBackoff,
  WorkflowDelayFunction,
  WorkflowSleepDuration,
  WorkflowStepConfig,
} from "./api.ts";

/** A wait shorter than this runs in memory on workerd (W:54). */
export const REST_MS = 60 * 1000;
/** The step limit by default (W:62). */
export const STEP_LIMIT = 10_000;
/** How long a delay function has to return (W:58). */
export const DELAY_FN_MS = 5_000;
/** `waitForEvent`'s timeout by default (W:1024). */
export const EVENT_TIMEOUT = "24 hours";

/** A step's config with its defaults (W:63-66). */
export type FullStepConfig = {
  retries: {
    limit: number;
    delay: WorkflowSleepDuration | string | WorkflowDelayFunction;
    backoff?: WorkflowBackoff;
  };
  timeout: WorkflowSleepDuration | string;
  sensitive?: "output";
};

export const STEP_DEFAULTS: FullStepConfig = {
  retries: { limit: 5, delay: 10_000, backoff: "exponential" },
  timeout: "10 minutes",
};

const DAY = 24 * 60 * 60 * 1000;
const UNITS: Record<string, number> = {
  millisecond: 1,
  second: 1000,
  minute: 60 * 1000,
  hour: 60 * 60 * 1000,
  day: DAY,
  week: 7 * DAY,
  month: 30 * DAY,
  year: 365 * DAY,
};
const BACKOFF = new Set(["constant", "linear", "exponential"]);
const ID = /^[a-zA-Z0-9_][a-zA-Z0-9-_]*$/;

/** Milliseconds: a number, or "<n> <unit>[s]" (W:228-235). */
export function durationMs(d: unknown): number {
  if (typeof d === "number") return d;
  const m = /^\s*(\d+(?:\.\d+)?)\s*([a-z]+?)s?\s*$/.exec(String(d));
  const unit = m && UNITS[m[2]];
  if (!m || !unit) throw new TypeError(`Invalid duration "${d}"`);
  return Number(m[1]) * unit;
}

/** `durationMs(d)`, or NaN when `d` is not a duration (W:196-203). */
export function durationOrNaN(d: unknown): number {
  try {
    return durationMs(d);
  } catch {
    return Number.NaN;
  }
}

const span = (d: unknown) =>
  (typeof d === "number" && d >= 0) || (typeof d === "string" && durationOrNaN(d) >= 0);

/** Whether `c` is a step config: only these keys, with these values (W:209-226). */
export function validStepConfig(c: unknown): boolean {
  if (c === undefined) return true;
  if (typeof c !== "object" || c === null) return false;
  const { retries: r, timeout, sensitive, ...rest } = c as Record<string, unknown>;
  if (Object.keys(rest).length > 0) return false;
  if (sensitive !== undefined && sensitive !== "output") return false;
  if (timeout !== undefined && (!span(timeout) || timeout === 0)) return false;
  if (r === undefined) return true;
  if (typeof r !== "object" || r === null) return false;
  const { limit, delay, backoff, ...other } = r as Record<string, unknown>;
  return (
    Object.keys(other).length === 0 &&
    Number.isInteger(limit) &&
    (limit as number) >= 0 &&
    (typeof delay === "function" || span(delay)) &&
    (backoff === undefined || BACKOFF.has(backoff as string))
  );
}

/** The config with its defaults: `retries` merged key by key (W:237-241). */
export function stepConfig(config: WorkflowStepConfig | undefined): FullStepConfig {
  return {
    ...STEP_DEFAULTS,
    ...config,
    retries: { ...STEP_DEFAULTS.retries, ...config?.retries },
  } as FullStepConfig;
}

/** The config as callbacks see it: without a delay function (W:243-248). */
export function shownConfig(cfg: FullStepConfig): FullStepConfig {
  const shown = { ...cfg, retries: { ...cfg.retries } };
  if (typeof cfg.retries.delay === "function") delete (shown.retries as { delay?: unknown }).delay;
  return shown;
}

/** The delay before the retry after `attempt`, for a delay that is a duration (W:989-992). */
export function backoffDelay(retries: FullStepConfig["retries"], attempt: number): number {
  const base = durationMs(retries.delay);
  if (retries.backoff === "linear") return base * attempt;
  if (retries.backoff === "exponential") return base * 2 ** (attempt - 1);
  return base;
}

/** An `Error` named `name` (W:159). */
export const namedError = (name: string, message: string): Error =>
  Object.assign(new Error(message), { name });

/** A `WorkflowError` with its code (W:160-161). */
export const workflowError = (code: string, message: string): Error =>
  namedError("WorkflowError", `(${code}) ${message}`);

/** A `WorkflowFatalError`: the instance ends errored (W:162). */
export const fatalError = (message: string): Error => namedError("WorkflowFatalError", message);

/** What a step of a run that may no longer take steps throws (W:163-165). */
export const abortedError = (): Error =>
  namedError("WorkflowAbortedError", "This run of the instance has ended");

/** `{name, message}` of anything thrown (W:168-171). */
export const plainError = (e: unknown): { name: string; message: string } => ({
  name: (e as Error)?.name ?? "Error",
  message: (e as Error)?.message ?? String(e),
});

/** Thrown by a step to fail at once, without retries (workflows-api.ts `NonRetryableError`). */
export class NonRetryableError extends Error {
  constructor(message: string, name = "NonRetryableError") {
    super(message);
    this.name = name;
  }
}

/** A NonRetryableError keeps its name across RPC only in its message (W:172-175). */
export const isNonRetryable = (e: unknown): boolean =>
  (e as Error)?.name === "NonRetryableError" ||
  String((e as Error)?.message).startsWith("NonRetryableError");

/**
 * A NonRetryableError as its step's attempt logs it (`attempt` given), else as the instance's
 * error when `run()` does not handle it (W:179-192). This is workerd's behaviour without the
 * `workflows_preserve_non_retryable_error_message` compatibility flag.
 */
export function nonRetryableError(e: unknown, attempt?: number): { name: string; message: string } {
  const message = String((e as Error)?.message).replace(/^NonRetryableError:?\s*/, "");
  return {
    name: "WorkflowFatalError",
    message: attempt
      ? `Step threw a NonRetryableError with message "${message}"`
      : "The execution of the Workflow instance was terminated, as a step " +
        "threw an NonRetryableError and it was not handled",
  };
}

/** The instance's error when `run()` throws `e` (W:193-194). */
export const failureOf = (e: unknown): { name: string; message: string } =>
  isNonRetryable(e) ? nonRetryableError(e) : plainError(e);

/** Whether `id` is an instance id: ≤100 of `[a-zA-Z0-9_-]`, not starting with `-` (W:67, 1671). */
export const validInstanceId = (id: unknown): id is string =>
  typeof id === "string" && id.length <= 100 && ID.test(id);

/** Whether `name` is a step name: ≤256 characters, no control characters (W:627-637). */
export function checkStepName(name: unknown): asserts name is string {
  const control = typeof name === "string" && [...name].some((c) => c.charCodeAt(0) < 0x20);
  if (typeof name !== "string" || name.length > 256 || control) {
    throw fatalError(
      `Step name "${name}" exceeds max length (256 chars) or invalid characters found`,
    );
  }
}

/** JavaScript's own error types: they keep their type across workerd's RPC. */
const BUILTIN_ERRORS = new Set([
  "Error",
  "EvalError",
  "RangeError",
  "ReferenceError",
  "SyntaxError",
  "TypeError",
  "URIError",
  "AggregateError",
]);

/**
 * An error as it arrives across workerd's RPC, which separates the engine, the binding and the
 * Worker running `run()`: one of JavaScript's own error types keeps its type; any other arrives as
 * an `Error` whose message is `<name>: <message>`. So workflow code catching a step's
 * `WorkflowTimeoutError` sees `Error: WorkflowTimeoutError: …`, and a caller of the binding sees
 * `Error: WorkflowError: (instance.not_found) …` (as on `workerd serve` and CellB; cellb.dev
 * docs/services/workflows.md, "How CellB hosts it").
 */
export function acrossRpc(e: unknown): unknown {
  if (!(e instanceof Error) || BUILTIN_ERRORS.has(e.name)) return e;
  return new Error(`${e.name}: ${e.message}`);
}
