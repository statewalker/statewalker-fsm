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

/**
 * What the rules are given (statewalker/statewalker-fsm#474): an isolate that cannot import this
 * module gets them generated from their source (`stepRulesWith`, steps.ts' `stepRuntimeSource`),
 * so they keep no data at module scope.
 */
export const STEP_RULE_DATA = {
  /** Milliseconds per unit of a duration. */
  units: {
    millisecond: 1,
    second: 1000,
    minute: 60 * 1000,
    hour: 60 * 60 * 1000,
    day: DAY,
    week: 7 * DAY,
    month: 30 * DAY,
    year: 365 * DAY,
  } as Record<string, number>,
  backoff: ["constant", "linear", "exponential"],
  defaults: STEP_DEFAULTS,
  /** JavaScript's own error types: they keep their type across workerd's RPC. */
  builtinErrors: [
    "Error",
    "EvalError",
    "RangeError",
    "ReferenceError",
    "SyntaxError",
    "TypeError",
    "URIError",
    "AggregateError",
  ],
};

export type StepRuleData = typeof STEP_RULE_DATA;

/** The rules over their data: what the step runtime runs on. */
export type StepRules = {
  durationMs(d: unknown): number;
  durationOrNaN(d: unknown): number;
  validStepConfig(c: unknown): boolean;
  stepConfig(config: WorkflowStepConfig | undefined): FullStepConfig;
  shownConfig(cfg: FullStepConfig): FullStepConfig;
  backoffDelay(retries: FullStepConfig["retries"], attempt: number): number;
  namedError(name: string, message: string): Error;
  workflowError(code: string, message: string): Error;
  fatalError(message: string): Error;
  abortedError(): Error;
  plainError(e: unknown): { name: string; message: string };
  isNonRetryable(e: unknown): boolean;
  nonRetryableError(e: unknown, attempt?: number): { name: string; message: string };
  failureOf(e: unknown): { name: string; message: string };
  validInstanceId(id: unknown): id is string;
  checkStepName(name: unknown): asserts name is string;
  acrossRpc(e: unknown): unknown;
};

/**
 * The rules over `data`. Self-contained, as the generated source needs it (definitions/
 * trigger-api.ts has the constraints): no reference to module scope, methods only, each reaching
 * the others through `r`.
 */
export function stepRulesWith(data: StepRuleData): StepRules {
  const r: StepRules = {
    // Milliseconds: a number, or "<n> <unit>[s]" (W:228-235).
    durationMs(d) {
      if (typeof d === "number") return d;
      const m = /^\s*(\d+(?:\.\d+)?)\s*([a-z]+?)s?\s*$/.exec(String(d));
      const unit = m && data.units[m[2]];
      if (!m || !unit) throw new TypeError(`Invalid duration "${d}"`);
      return Number(m[1]) * unit;
    },
    // `durationMs(d)`, or NaN when `d` is not a duration (W:196-203).
    durationOrNaN(d) {
      try {
        return r.durationMs(d);
      } catch {
        return Number.NaN;
      }
    },
    // Whether `c` is a step config: only these keys, with these values (W:209-226).
    validStepConfig(c) {
      if (c === undefined) return true;
      if (typeof c !== "object" || c === null) return false;
      const { retries, timeout, sensitive, ...rest } = c as Record<string, unknown>;
      if (Object.keys(rest).length > 0) return false;
      if (sensitive !== undefined && sensitive !== "output") return false;
      const spans: unknown[] = [];
      if (timeout !== undefined) {
        if (timeout === 0) return false;
        spans.push(timeout);
      }
      if (retries !== undefined) {
        if (typeof retries !== "object" || retries === null) return false;
        const { limit, delay, backoff, ...other } = retries as Record<string, unknown>;
        if (Object.keys(other).length > 0) return false;
        if (!Number.isInteger(limit) || (limit as number) < 0) return false;
        if (backoff !== undefined && !data.backoff.includes(backoff as string)) return false;
        if (typeof delay !== "function") spans.push(delay);
      }
      // Each a span: a number or a duration of at least 0.
      for (const d of spans) {
        const ok =
          (typeof d === "number" && d >= 0) || (typeof d === "string" && r.durationOrNaN(d) >= 0);
        if (!ok) return false;
      }
      return true;
    },
    // The config with its defaults: `retries` merged key by key (W:237-241).
    stepConfig(config) {
      return {
        ...data.defaults,
        ...config,
        retries: { ...data.defaults.retries, ...config?.retries },
      } as FullStepConfig;
    },
    // The config as callbacks see it: without a delay function (W:243-248).
    shownConfig(cfg) {
      const shown = { ...cfg, retries: { ...cfg.retries } };
      if (typeof cfg.retries.delay === "function") {
        delete (shown.retries as { delay?: unknown }).delay;
      }
      return shown;
    },
    // The delay before the retry after `attempt`, for a delay that is a duration (W:989-992).
    backoffDelay(retries, attempt) {
      const base = r.durationMs(retries.delay);
      if (retries.backoff === "linear") return base * attempt;
      if (retries.backoff === "exponential") return base * 2 ** (attempt - 1);
      return base;
    },
    // An `Error` named `name` (W:159).
    namedError(name, message) {
      return Object.assign(new Error(message), { name });
    },
    // A `WorkflowError` with its code (W:160-161).
    workflowError(code, message) {
      return r.namedError("WorkflowError", `(${code}) ${message}`);
    },
    // A `WorkflowFatalError`: the instance ends errored (W:162).
    fatalError(message) {
      return r.namedError("WorkflowFatalError", message);
    },
    // What a step of a run that may no longer take steps throws (W:163-165).
    abortedError() {
      return r.namedError("WorkflowAbortedError", "This run of the instance has ended");
    },
    // `{name, message}` of anything thrown (W:168-171).
    plainError(e) {
      return {
        name: (e as Error)?.name ?? "Error",
        message: (e as Error)?.message ?? String(e),
      };
    },
    // A NonRetryableError keeps its name across RPC only in its message (W:172-175).
    isNonRetryable(e) {
      return (
        (e as Error)?.name === "NonRetryableError" ||
        String((e as Error)?.message).startsWith("NonRetryableError")
      );
    },
    // A NonRetryableError as its step's attempt logs it (`attempt` given), else as the instance's
    // error when `run()` does not handle it (W:179-192). This is workerd's behaviour without the
    // `workflows_preserve_non_retryable_error_message` compatibility flag.
    nonRetryableError(e, attempt) {
      const message = String((e as Error)?.message).replace(/^NonRetryableError:?\s*/, "");
      return {
        name: "WorkflowFatalError",
        message: attempt
          ? `Step threw a NonRetryableError with message "${message}"`
          : "The execution of the Workflow instance was terminated, as a step " +
            "threw an NonRetryableError and it was not handled",
      };
    },
    // The instance's error when `run()` throws `e` (W:193-194).
    failureOf(e) {
      return r.isNonRetryable(e) ? r.nonRetryableError(e) : r.plainError(e);
    },
    // Whether `id` is an instance id: ≤100 of `[a-zA-Z0-9_-]`, not starting with `-` (W:67, 1671).
    validInstanceId(id): id is string {
      return typeof id === "string" && id.length <= 100 && /^[a-zA-Z0-9_][a-zA-Z0-9-_]*$/.test(id);
    },
    // Whether `name` is a step name: ≤256 characters, no control characters (W:627-637).
    checkStepName(name): asserts name is string {
      const control = typeof name === "string" && [...name].some((c) => c.charCodeAt(0) < 0x20);
      if (typeof name !== "string" || name.length > 256 || control) {
        throw r.fatalError(
          `Step name "${name}" exceeds max length (256 chars) or invalid characters found`,
        );
      }
    },
    // An error as it arrives across workerd's RPC (see `acrossRpc` below).
    acrossRpc(e) {
      if (!(e instanceof Error) || data.builtinErrors.includes(e.name)) return e;
      return new Error(`${e.name}: ${e.message}`);
    },
  };
  return r;
}

const RULES = stepRulesWith(STEP_RULE_DATA);

/** Milliseconds: a number, or "<n> <unit>[s]" (W:228-235). */
export const durationMs: (d: unknown) => number = RULES.durationMs;

/** `durationMs(d)`, or NaN when `d` is not a duration (W:196-203). */
export const durationOrNaN: (d: unknown) => number = RULES.durationOrNaN;

/** Whether `c` is a step config: only these keys, with these values (W:209-226). */
export const validStepConfig: (c: unknown) => boolean = RULES.validStepConfig;

/** The config with its defaults: `retries` merged key by key (W:237-241). */
export const stepConfig: (config: WorkflowStepConfig | undefined) => FullStepConfig =
  RULES.stepConfig;

/** The config as callbacks see it: without a delay function (W:243-248). */
export const shownConfig: (cfg: FullStepConfig) => FullStepConfig = RULES.shownConfig;

/** The delay before the retry after `attempt`, for a delay that is a duration (W:989-992). */
export const backoffDelay: (retries: FullStepConfig["retries"], attempt: number) => number =
  RULES.backoffDelay;

/** An `Error` named `name` (W:159). */
export const namedError: (name: string, message: string) => Error = RULES.namedError;

/** A `WorkflowError` with its code (W:160-161). */
export const workflowError: (code: string, message: string) => Error = RULES.workflowError;

/** A `WorkflowFatalError`: the instance ends errored (W:162). */
export const fatalError: (message: string) => Error = RULES.fatalError;

/** What a step of a run that may no longer take steps throws (W:163-165). */
export const abortedError: () => Error = RULES.abortedError;

/** `{name, message}` of anything thrown (W:168-171). */
export const plainError: (e: unknown) => { name: string; message: string } = RULES.plainError;

/** Thrown by a step to fail at once, without retries (workflows-api.ts `NonRetryableError`). */
export class NonRetryableError extends Error {
  constructor(message: string, name = "NonRetryableError") {
    super(message);
    this.name = name;
  }
}

/** A NonRetryableError keeps its name across RPC only in its message (W:172-175). */
export const isNonRetryable: (e: unknown) => boolean = RULES.isNonRetryable;

/**
 * A NonRetryableError as its step's attempt logs it (`attempt` given), else as the instance's
 * error when `run()` does not handle it (W:179-192). This is workerd's behaviour without the
 * `workflows_preserve_non_retryable_error_message` compatibility flag.
 */
export const nonRetryableError: (
  e: unknown,
  attempt?: number,
) => { name: string; message: string } = RULES.nonRetryableError;

/** The instance's error when `run()` throws `e` (W:193-194). */
export const failureOf: (e: unknown) => { name: string; message: string } = RULES.failureOf;

/** Whether `id` is an instance id: ≤100 of `[a-zA-Z0-9_-]`, not starting with `-` (W:67, 1671). */
export const validInstanceId: (id: unknown) => id is string = RULES.validInstanceId;

/** Whether `name` is a step name: ≤256 characters, no control characters (W:627-637). */
export const checkStepName: (name: unknown) => asserts name is string = RULES.checkStepName;

/**
 * An error as it arrives across workerd's RPC, which separates the engine, the binding and the
 * Worker running `run()`: one of JavaScript's own error types keeps its type; any other arrives as
 * an `Error` whose message is `<name>: <message>`. So workflow code catching a step's
 * `WorkflowTimeoutError` sees `Error: WorkflowTimeoutError: …`, and a caller of the binding sees
 * `Error: WorkflowError: (instance.not_found) …` (as on `workerd serve` and CellB; cellb.dev
 * docs/services/workflows.md, "How CellB hosts it").
 */
export const acrossRpc: (e: unknown) => unknown = RULES.acrossRpc;
