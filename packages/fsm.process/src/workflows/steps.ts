// The step runtime: Cloudflare Workflows' `step` API (`do`, `sleep`, `sleepUntil`,
// `waitForEvent`) over a journal of step records, a clock and waits that a host gives
// (statewalker/statewalker-root#884). It depends on no Workflows engine.
//
// The model is workerd's (src/workerd/server/workflows/workflows.js v1.20261207.1, Apache-2.0;
// "W:<lines>" cites it): the code runs from the top every time its host runs it again; a step is
// keyed by its type, its name and the n-th call of that name (`s:<type>:<n>:<name>`, W:627-648); a
// step that completed returns its record, a failed one throws its recorded error, and a wait keeps
// its deadline. An attempt is recorded before its callback runs (write-ahead, W:823-826), so an
// attempt found started was interrupted: by default it counts as a failed attempt and the step is
// retried at once, as workerd does (W:795-817, recovery `retry`); with recovery `fail` it fails
// instead, never running the effect twice (the FSM engine's own policy, job-records.ts). The
// events it logs and the errors it throws are workerd's, so that the same code observes the same
// steps on both engines. Errors cross between the code and the runtime as across workerd's RPC
// (`acrossRpc`): a step's own error types reach `run()` as `Error: <name>: <message>`.
//
// Differences: step results are kept in the host's journal, which stores JSON (a FSM run's files):
// a result must survive a JSON round trip. ReadableStream results and rollbacks are not supported
// (each refused with a `WorkflowFatalError`); waits always wait in memory, the host running the
// code again after a restart.
// One definition, also run where this module cannot be imported (statewalker/statewalker-fsm#474):
// an isolate that runs process code (a Worker Loader's worker, a worker of the isolated pool) gets
// the runtime generated from these functions' own source (`stepRuntimeSource`), so they keep to
// trigger-api.ts' constraints: no reference to module scope, methods rather than named functions,
// the rules given as a parameter.
//
import type {
  WorkflowReceivedEvent,
  WorkflowRollback,
  WorkflowStep,
  WorkflowStepConfig,
  WorkflowStepContext,
  WorkflowStepEvent,
} from "./api.ts";
import {
  DELAY_FN_MS,
  EVENT_TIMEOUT,
  type FullStepConfig,
  STEP_LIMIT,
  STEP_RULE_DATA,
  type StepRules,
  stepRulesWith,
} from "./rules.ts";

export type StepType = "do" | "sleep" | "waitForEvent";

/** One step's record (W:627-648, 787-956): what a replay of the code finds. */
export type StepRecord = {
  /** Its place in the order steps were first reached. */
  ord: number;
  type: StepType;
  name: string;
  count: number;
  /** `do`: attempts started so far (each counted before its callback runs). */
  attempts?: number;
  /** `do`: when the next attempt may start. */
  retryAt?: number;
  /** `sleep`, `waitForEvent`: when the wait ends. */
  deadline?: number;
  done?: true;
  /** A `do`'s result, a `waitForEvent`'s event (its timestamp in milliseconds). */
  value?: unknown;
  error?: { name: string; message: string };
};

/** An event sent to the code, buffered until a wait takes it (W:1404-1411). */
export type StoredEvent = { type: string; payload: unknown; timestamp: number };

/** The host's journal of one run of the code. */
export type StepStore = {
  /** The step records, by key; the runtime changes them in place, then saves. */
  readonly records: Record<string, StepRecord>;
  /**
   * Removes and returns the oldest buffered event of `type`; durable with the next `save`. A
   * store elsewhere answers asynchronously: it must keep the event in what other saves write
   * until the save that records its take (step-journal.ts reserves it).
   */
  takeEvent(type: string): StoredEvent | undefined | Promise<StoredEvent | undefined>;
  /** Appends to the run's step log (saved with the next `save`). */
  log(event: WorkflowStepEvent): void;
  /** Stores the records, the buffered events and the log together; resolves once durable. */
  save(): Promise<void>;
};

/** A wait the host gives: resolved at `at` (`timeout`), or by an event of `type` (`event`). */
export type StepWait = { promise: Promise<"timeout" | "event">; cancel(): void };

/** What the step runtime runs on. */
export type StepPort = {
  store: StepStore;
  /** The host's clock, in milliseconds since the epoch. */
  now(): number;
  /**
   * Waits until `at` on the host's clock, or until an event of `type` is sent. Rejects once
   * `signal` is aborted. `rest`: the code does nothing else meanwhile (a sleep, a retry's delay,
   * an event wait), so its host may count it as resting; otherwise the wait guards work under way
   * (an attempt's timeout).
   */
  wait(at: number, type?: string, rest?: boolean): StepWait;
  /** Aborted when this run of the code ends (its host stopped it): its steps throw. */
  signal: AbortSignal;
  /** Resolves when steps may go on (while the host is paused, once it resumes). */
  enter?(): Promise<void>;
  /**
   * Brings `now()` up to the host's clock, where it is elsewhere (an isolate's port): called
   * after the code ran (a callback, a delay function), before the time is read again.
   */
  sync?(): Promise<void>;
  /** What an interrupted attempt does: `retry` (workerd's behaviour, the default) or `fail`. */
  recovery?: "retry" | "fail";
  /** The step limit (W:62, 763-769). */
  stepLimit?: number;
};

/** The key of the n-th step of `type` named `name` (W:641). */
export const stepKey = (type: StepType, count: number, name: string) =>
  `s:${type}:${count}:${name}`;

/** The step API over `port`: one per run of the code (counts start at 1). */
export function createWorkflowStep(port: StepPort): WorkflowStep {
  return workflowStepWith(port, stepRulesWith(STEP_RULE_DATA), {
    stepLimit: STEP_LIMIT,
    delayFnMs: DELAY_FN_MS,
    eventTimeout: EVENT_TIMEOUT,
  });
}

/** The runtime's constants (rules.ts). */
export type StepLimits = { stepLimit: number; delayFnMs: number; eventTimeout: string };

/**
 * The step API over `port`, on `rules` (stepRulesWith). Self-contained: it is also shipped as
 * source (`stepRuntimeSource`).
 */
export function workflowStepWith(
  port: StepPort,
  rules: StepRules,
  limits: StepLimits,
): WorkflowStep {
  const { store } = port;
  const counts = new Map<string, number>();
  const state = { steps: 0 };
  const rt = {
    ended(): boolean {
      return port.signal.aborted;
    },
    async enter() {
      if (rt.ended()) throw rules.abortedError();
      await port.enter?.();
      if (rt.ended()) throw rules.abortedError();
    },
    async sync() {
      await port.sync?.();
    },
    /** Waits on the host; a run that ended meanwhile throws WorkflowAbortedError. */
    async waitFor(wait: StepWait): Promise<"timeout" | "event"> {
      try {
        return await wait.promise;
      } catch {
        throw rules.abortedError();
      }
    },
    record(type: StepType, name: string) {
      rules.checkStepName(name);
      const k = `${type}:${name}`;
      const count = (counts.get(k) ?? 0) + 1;
      counts.set(k, count);
      const key = `s:${type}:${count}:${name}`;
      let r = store.records[key];
      if (!r) {
        const ord = Object.keys(store.records).length + 1;
        r = { ord, type, name, count };
      }
      return { key, count, record: r };
    },
    async put(key: string, r: StepRecord) {
      (store.records as Record<string, StepRecord>)[key] = r;
      await store.save();
    },

    /** What a `do` step's callback is given. */
    context(
      name: string,
      count: number,
      shown: FullStepConfig,
      attempt: number,
    ): WorkflowStepContext {
      return { step: { name, count }, attempt, config: shown as WorkflowStepConfig };
    },

    async retryDelay(
      cfg: FullStepConfig,
      failure: unknown,
      ctx: WorkflowStepContext,
      attempt: number,
    ): Promise<number> {
      const { delay } = cfg.retries;
      if (typeof delay !== "function") return rules.backoffDelay(cfg.retries, attempt);
      // A delay function has DELAY_FN_MS to return a duration (W:961-988).
      const step = `${ctx.step.name}-${ctx.step.count}`;
      const prefix = `The delay function for step "${step}" `;
      const timeout = port.wait(port.now() + limits.delayFnMs);
      let d: unknown;
      try {
        d = await Promise.race([
          Promise.resolve()
            .then(() => delay({ ctx, error: failure }))
            .catch((e) => {
              throw rules.acrossRpc(e);
            }),
          timeout.promise.then(() => "timeout"),
        ]);
      } catch (e) {
        throw rules.namedError(
          "NonRetryableDelayError",
          `${prefix}threw an error: ${(e as Error)?.message}`,
        );
      } finally {
        timeout.cancel();
      }
      if (d === "timeout") {
        throw rules.namedError(
          "NonRetryableDelayError",
          `${prefix}did not return within 5 seconds`,
        );
      }
      const value = typeof d === "string" ? rules.durationOrNaN(d) : (d as number);
      if (!Number.isFinite(value) || value < 0) {
        throw rules.namedError(
          "NonRetryableDelayError",
          `${prefix}returned an invalid delay value (expected a number of ms or a duration string like "30 seconds")`,
        );
      }
      return value;
    },

    async doStep(
      name: string,
      config: WorkflowStepConfig | ((ctx: WorkflowStepContext) => unknown),
      callback?: ((ctx: WorkflowStepContext) => unknown) | WorkflowRollback,
      rollback?: WorkflowRollback,
    ): Promise<unknown> {
      if (typeof config === "function") {
        [config, callback, rollback] = [{}, config, callback as WorkflowRollback | undefined];
      }
      if (typeof callback !== "function") {
        throw rules.fatalError(`Step "${name}" requires a callback function`);
      }
      if (!rules.validStepConfig(config)) {
        throw rules.fatalError(
          `Step config for "${name}" is in a invalid format. See ` +
            "https://developers.cloudflare.com/workflows/build/sleeping-and-retrying/",
        );
      }
      if (rollback !== undefined) {
        throw rules.fatalError(
          `Step "${name}" registers a rollback, which this engine does not run`,
        );
      }
      const run = callback as (ctx: WorkflowStepContext) => unknown;
      await rt.enter();
      const limit = port.stepLimit ?? limits.stepLimit;
      if (++state.steps > limit) {
        throw rules.fatalError(
          `The limit of ${limit} steps has been reached. This limit can be changed in your worker configuration.`,
        );
      }
      const cfg = rules.stepConfig(config);
      const shown = rules.shownConfig(cfg);
      const { key, count, record: r } = rt.record("do", name);
      const stepName = `${name}-${count}`;
      if (r.done) return r.value;
      if (r.error) throw rules.namedError(r.error.name, r.error.message);
      if (r.attempts === undefined) {
        r.attempts = 0;
        const logged = { ...shown, retries: { ...shown.retries } };
        if (typeof cfg.retries.delay === "function") logged.retries.delay = "[dynamic]";
        store.log({ type: "step_started", stepName, config: logged });
        await rt.put(key, r);
      }
      // An attempt the host stopped in (W:795-817).
      if (r.attempts > 0 && r.retryAt === undefined) {
        const attempt = r.attempts;
        store.log({
          type: "attempt_errored",
          stepName,
          attempt,
          error: {
            name: "WorkflowInternalError",
            message: "Attempt failed due to internal workflows error",
          },
        });
        if (port.recovery === "fail" || attempt > cfg.retries.limit) {
          const e = rules.namedError(
            "WorkflowInternalError",
            `Attempt ${attempt} of step "${name}" did not finish`,
          );
          r.error = rules.plainError(e);
          store.log({ type: "step_errored", stepName });
          await rt.put(key, r);
          throw e;
        }
        r.retryAt = port.now();
        await rt.put(key, r);
      }
      for (;;) {
        if ((r.retryAt as number) > port.now()) {
          await rt.waitFor(port.wait(r.retryAt as number, undefined, true));
        }
        await rt.enter();
        const attempt = ++(r.attempts as number);
        delete r.retryAt;
        store.log({ type: "attempt_started", stepName, attempt });
        await rt.put(key, r); // write-ahead: the attempt is recorded before its effect
        if (rt.ended()) throw rules.abortedError();
        const ms = rules.durationMs(cfg.timeout);
        const timeout = port.wait(port.now() + ms);
        let value: unknown;
        let failure: unknown;
        let failed = false;
        try {
          value = await Promise.race([
            Promise.resolve()
              .then(() => run(rt.context(name, count, shown, attempt)))
              .catch((e) => {
                throw rules.acrossRpc(e);
              }),
            timeout.promise.then(
              () => {
                throw rules.namedError("WorkflowTimeoutError", `Execution timed out after ${ms}ms`);
              },
              () => {
                throw rules.abortedError();
              },
            ),
          ]);
        } catch (e) {
          failure = e;
          failed = true;
        } finally {
          timeout.cancel();
        }
        if (rt.ended()) throw rules.abortedError();
        if (!failed) {
          try {
            value = structuredClone(value);
          } catch {
            throw rules.fatalError(
              `The execution of the Workflow instance was terminated, as the step "${name}" returned a value which is not serialisable`,
            );
          }
          r.done = true;
          r.value = value;
          store.log({ type: "attempt_completed", stepName, attempt });
          const output = cfg.sensitive === "output" ? "[REDACTED]" : value;
          store.log({
            type: "step_completed",
            stepName,
            ...(output === undefined ? {} : { output }),
          });
          await rt.put(key, r);
          return value;
        }
        await rt.sync();
        if (rules.isNonRetryable(failure) || attempt > cfg.retries.limit) {
          throw await rt.failStep(key, r, stepName, attempt, failure, failure);
        }
        let retryDelayMs: number;
        try {
          retryDelayMs = await rt.retryDelay(
            cfg,
            failure,
            rt.context(name, count, shown, attempt),
            attempt,
          );
        } catch (e) {
          if (rt.ended()) throw rules.abortedError();
          throw await rt.failStep(key, r, stepName, attempt, failure, e);
        }
        await rt.sync();
        r.retryAt = port.now() + retryDelayMs;
        store.log({
          type: "attempt_errored",
          stepName,
          attempt,
          retryDelayMs,
          error: rules.plainError(failure),
        });
        await rt.put(key, r);
      }
    },

    /** A step's last attempt failed with `failure`: it fails with `thrown`, recorded. */
    async failStep(
      key: string,
      r: StepRecord,
      stepName: string,
      attempt: number,
      failure: unknown,
      thrown: unknown,
    ): Promise<unknown> {
      r.error = rules.plainError(thrown);
      const error = rules.isNonRetryable(failure)
        ? rules.nonRetryableError(failure, attempt)
        : rules.plainError(failure);
      store.log({ type: "attempt_errored", stepName, attempt, error });
      store.log({ type: "step_errored", stepName });
      await rt.put(key, r);
      return thrown;
    },

    async sleep(name: string, duration: unknown, until?: Date | number) {
      await rt.enter();
      const { key, count, record: r } = rt.record("sleep", name);
      if (r.done) return;
      const stepName = `${name}-${count}`;
      if (r.deadline === undefined) {
        const now = port.now();
        r.deadline = until === undefined ? now + rules.durationMs(duration) : +new Date(until);
        if (r.deadline < now) {
          throw new Error("You can't sleep until a time in the past, time-traveler");
        }
        store.log({ type: "sleep_started", stepName, durationMs: r.deadline - now });
        await rt.put(key, r);
      }
      if (r.deadline > port.now()) await rt.waitFor(port.wait(r.deadline, undefined, true));
      await rt.enter();
      r.done = true;
      store.log({ type: "sleep_completed", stepName });
      await rt.put(key, r);
    },

    received(value: unknown): WorkflowReceivedEvent {
      const e = value as StoredEvent;
      return { type: e.type, payload: e.payload, timestamp: new Date(e.timestamp) };
    },

    async waitForEvent(
      name: string,
      options: { type: string; timeout?: unknown } = { type: "" },
    ): Promise<WorkflowReceivedEvent> {
      const { type } = options;
      const timeout = options.timeout === undefined ? limits.eventTimeout : options.timeout;
      await rt.enter();
      const { key, count, record: r } = rt.record("waitForEvent", name);
      if (r.done) return rt.received(r.value);
      if (r.error) throw rules.namedError(r.error.name, r.error.message);
      const stepName = `${name}-${count}`;
      if (r.deadline === undefined) {
        r.deadline = port.now() + rules.durationMs(timeout);
        store.log({ type: "wait_started", stepName, eventType: type });
        await rt.put(key, r);
      }
      for (;;) {
        await rt.enter();
        // Taken and recorded in one save, so a crash keeps one or the other (W:1037-1043): a
        // store that answers at once is not awaited, so no other save comes in between.
        const taking = store.takeEvent(type);
        const event =
          typeof (taking as Promise<unknown> | undefined)?.then === "function"
            ? await taking
            : (taking as StoredEvent | undefined);
        if (event) {
          r.done = true;
          r.value = event;
          store.log({ type: "wait_completed", stepName });
          await rt.put(key, r);
          return rt.received(event);
        }
        if (r.deadline > port.now()) {
          const why = await rt.waitFor(port.wait(r.deadline, type, true));
          if (why !== "timeout") continue;
        }
        await rt.enter();
        const e = rules.namedError(
          "WorkflowTimeoutError",
          `Execution timed out after ${rules.durationMs(timeout)}ms`,
        );
        r.error = rules.plainError(e);
        store.log({ type: "wait_timed_out", stepName });
        await rt.put(key, r);
        throw e;
      }
    },
  };

  // What `run()` sees thrown: errors as they cross workerd's RPC from the engine (rules.ts).
  const api = {
    do(...args: Parameters<typeof rt.doStep>) {
      return rt.doStep(...args).catch((e) => {
        throw rules.acrossRpc(e);
      });
    },
    sleep(name: string, duration: unknown) {
      return rt.sleep(name, duration).catch((e) => {
        throw rules.acrossRpc(e);
      });
    },
    sleepUntil(name: string, timestamp: Date | number) {
      return rt.sleep(name, undefined, timestamp).catch((e) => {
        throw rules.acrossRpc(e);
      });
    },
    waitForEvent(name: string, options: { type: string; timeout?: unknown }) {
      return rt.waitForEvent(name, options).catch((e) => {
        throw rules.acrossRpc(e);
      });
    },
  };
  return api as unknown as WorkflowStep;
}

/** A function's own source, bound to `name` (a build may have renamed the function). */
const defined = (name: string, fn: (...args: never[]) => unknown) =>
  `const ${name} = (${fn.toString()});\n`;

/**
 * The source of the step runtime for an isolate that cannot import this module: it defines
 * `workflowStep(port)`, the step API over a port (`createWorkflowStep`'s). It spreads objects: a
 * build of the engine below ES2018 is refused where the isolate's source is made, which also
 * ships the trigger evaluator (definitions/shipped-source.ts).
 */
export function stepRuntimeSource(): string {
  const limits: StepLimits = {
    stepLimit: STEP_LIMIT,
    delayFnMs: DELAY_FN_MS,
    eventTimeout: EVENT_TIMEOUT,
  };
  return (
    `const __STEP_RULE_DATA = ${JSON.stringify(STEP_RULE_DATA)};\n` +
    `const __STEP_LIMITS = ${JSON.stringify(limits)};\n` +
    defined("__stepRulesWith", stepRulesWith) +
    defined("__workflowStepWith", workflowStepWith) +
    "const workflowStep = (port) =>\n" +
    "  __workflowStepWith(port, __stepRulesWith(__STEP_RULE_DATA), __STEP_LIMITS);\n"
  );
}
