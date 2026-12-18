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
import type {
  WorkflowReceivedEvent,
  WorkflowRollback,
  WorkflowStep,
  WorkflowStepConfig,
  WorkflowStepContext,
  WorkflowStepEvent,
} from "./api.ts";
import {
  abortedError,
  acrossRpc,
  backoffDelay,
  checkStepName,
  DELAY_FN_MS,
  durationMs,
  durationOrNaN,
  EVENT_TIMEOUT,
  type FullStepConfig,
  fatalError,
  isNonRetryable,
  namedError,
  nonRetryableError,
  plainError,
  STEP_LIMIT,
  shownConfig,
  stepConfig,
  validStepConfig,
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
  /** Removes and returns the oldest buffered event of `type`; saved with the next `save`. */
  takeEvent(type: string): StoredEvent | undefined;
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
  /** What an interrupted attempt does: `retry` (workerd's behaviour, the default) or `fail`. */
  recovery?: "retry" | "fail";
  /** The step limit (W:62, 763-769). */
  stepLimit?: number;
};

const TIMEOUT = "timeout";

/** The key of the n-th step of `type` named `name` (W:641). */
export const stepKey = (type: StepType, count: number, name: string) =>
  `s:${type}:${count}:${name}`;

/** The step API over `port`: one per run of the code (counts start at 1). */
export function createWorkflowStep(port: StepPort): WorkflowStep {
  const { store } = port;
  const counts = new Map<string, number>();
  let steps = 0;

  const ended = () => port.signal.aborted;
  async function enter() {
    if (ended()) throw abortedError();
    await port.enter?.();
    if (ended()) throw abortedError();
  }
  /** Waits on the host; a run that ended meanwhile throws WorkflowAbortedError. */
  async function waitFor(wait: StepWait): Promise<"timeout" | "event"> {
    try {
      return await wait.promise;
    } catch {
      throw abortedError();
    }
  }
  function record(type: StepType, name: string) {
    checkStepName(name);
    const k = `${type}:${name}`;
    const count = (counts.get(k) ?? 0) + 1;
    counts.set(k, count);
    const key = stepKey(type, count, name);
    let r = store.records[key];
    if (!r) {
      const ord = Object.keys(store.records).length + 1;
      r = { ord, type, name, count };
    }
    return { key, count, record: r };
  }
  async function put(key: string, r: StepRecord) {
    (store.records as Record<string, StepRecord>)[key] = r;
    await store.save();
  }

  async function retryDelay(
    cfg: FullStepConfig,
    failure: unknown,
    ctx: WorkflowStepContext,
    attempt: number,
  ): Promise<number> {
    const { delay } = cfg.retries;
    if (typeof delay !== "function") return backoffDelay(cfg.retries, attempt);
    // A delay function has DELAY_FN_MS to return a duration (W:961-988).
    const step = `${ctx.step.name}-${ctx.step.count}`;
    const fail = (message: string) =>
      namedError("NonRetryableDelayError", `The delay function for step "${step}" ${message}`);
    const timeout = port.wait(port.now() + DELAY_FN_MS);
    let d: unknown;
    try {
      d = await Promise.race([
        Promise.resolve()
          .then(() => delay({ ctx, error: failure }))
          .catch((e) => {
            throw acrossRpc(e);
          }),
        timeout.promise.then(() => TIMEOUT),
      ]);
    } catch (e) {
      throw fail(`threw an error: ${(e as Error)?.message}`);
    } finally {
      timeout.cancel();
    }
    if (d === TIMEOUT) throw fail("did not return within 5 seconds");
    const value = typeof d === "string" ? durationOrNaN(d) : (d as number);
    if (!Number.isFinite(value) || value < 0) {
      throw fail(
        'returned an invalid delay value (expected a number of ms or a duration string like "30 seconds")',
      );
    }
    return value;
  }

  async function doStep(
    name: string,
    config: WorkflowStepConfig | ((ctx: WorkflowStepContext) => unknown),
    callback?: ((ctx: WorkflowStepContext) => unknown) | WorkflowRollback,
    rollback?: WorkflowRollback,
  ): Promise<unknown> {
    if (typeof config === "function") {
      [config, callback, rollback] = [{}, config, callback as WorkflowRollback | undefined];
    }
    if (typeof callback !== "function") {
      throw fatalError(`Step "${name}" requires a callback function`);
    }
    if (!validStepConfig(config)) {
      throw fatalError(
        `Step config for "${name}" is in a invalid format. See ` +
          "https://developers.cloudflare.com/workflows/build/sleeping-and-retrying/",
      );
    }
    if (rollback !== undefined) {
      throw fatalError(`Step "${name}" registers a rollback, which this engine does not run`);
    }
    const run = callback as (ctx: WorkflowStepContext) => unknown;
    await enter();
    const limit = port.stepLimit ?? STEP_LIMIT;
    if (++steps > limit) {
      throw fatalError(
        `The limit of ${limit} steps has been reached. This limit can be changed in your worker configuration.`,
      );
    }
    const cfg = stepConfig(config);
    const shown = shownConfig(cfg);
    const { key, count, record: r } = record("do", name);
    const ctx = (attempt: number): WorkflowStepContext => ({
      step: { name, count },
      attempt,
      config: shown as WorkflowStepConfig,
    });
    const stepName = `${name}-${count}`;
    if (r.done) return r.value;
    if (r.error) throw namedError(r.error.name, r.error.message);
    if (r.attempts === undefined) {
      r.attempts = 0;
      const logged = { ...shown, retries: { ...shown.retries } };
      if (typeof cfg.retries.delay === "function") logged.retries.delay = "[dynamic]";
      store.log({ type: "step_started", stepName, config: logged });
      await put(key, r);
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
        const e = namedError(
          "WorkflowInternalError",
          `Attempt ${attempt} of step "${name}" did not finish`,
        );
        r.error = plainError(e);
        store.log({ type: "step_errored", stepName });
        await put(key, r);
        throw e;
      }
      r.retryAt = port.now();
      await put(key, r);
    }
    for (;;) {
      if ((r.retryAt as number) > port.now()) {
        const wait = port.wait(r.retryAt as number, undefined, true);
        await waitFor(wait);
      }
      await enter();
      const attempt = ++(r.attempts as number);
      delete r.retryAt;
      store.log({ type: "attempt_started", stepName, attempt });
      await put(key, r); // write-ahead: the attempt is recorded before its effect
      if (ended()) throw abortedError();
      const ms = durationMs(cfg.timeout);
      const timeout = port.wait(port.now() + ms);
      let value: unknown;
      let failure: unknown;
      let failed = false;
      try {
        value = await Promise.race([
          Promise.resolve()
            .then(() => run(ctx(attempt)))
            .catch((e) => {
              throw acrossRpc(e);
            }),
          timeout.promise.then(
            () => {
              throw namedError("WorkflowTimeoutError", `Execution timed out after ${ms}ms`);
            },
            () => {
              throw abortedError();
            },
          ),
        ]);
      } catch (e) {
        failure = e;
        failed = true;
      } finally {
        timeout.cancel();
      }
      if (ended()) throw abortedError();
      if (!failed) {
        try {
          value = structuredClone(value);
        } catch {
          throw fatalError(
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
        await put(key, r);
        return value;
      }
      const plain = plainError(failure);
      const fail = async (thrown: unknown) => {
        r.error = plainError(thrown);
        const error = isNonRetryable(failure) ? nonRetryableError(failure, attempt) : plain;
        store.log({ type: "attempt_errored", stepName, attempt, error });
        store.log({ type: "step_errored", stepName });
        await put(key, r);
        return thrown;
      };
      if (isNonRetryable(failure) || attempt > cfg.retries.limit) throw await fail(failure);
      let retryDelayMs: number;
      try {
        retryDelayMs = await retryDelay(cfg, failure, ctx(attempt), attempt);
      } catch (e) {
        if (ended()) throw abortedError();
        throw await fail(e);
      }
      r.retryAt = port.now() + retryDelayMs;
      store.log({ type: "attempt_errored", stepName, attempt, retryDelayMs, error: plain });
      await put(key, r);
    }
  }

  async function sleep(name: string, duration: unknown, until?: Date | number) {
    await enter();
    const { key, count, record: r } = record("sleep", name);
    if (r.done) return;
    const stepName = `${name}-${count}`;
    if (r.deadline === undefined) {
      const now = port.now();
      r.deadline = until === undefined ? now + durationMs(duration) : +new Date(until);
      if (r.deadline < now) {
        throw new Error("You can't sleep until a time in the past, time-traveler");
      }
      store.log({ type: "sleep_started", stepName, durationMs: r.deadline - now });
      await put(key, r);
    }
    if (r.deadline > port.now()) await waitFor(port.wait(r.deadline, undefined, true));
    await enter();
    r.done = true;
    store.log({ type: "sleep_completed", stepName });
    await put(key, r);
  }

  const received = (value: unknown): WorkflowReceivedEvent => {
    const e = value as StoredEvent;
    return { type: e.type, payload: e.payload, timestamp: new Date(e.timestamp) };
  };

  async function waitForEvent(
    name: string,
    { type, timeout = EVENT_TIMEOUT }: { type: string; timeout?: unknown } = { type: "" },
  ): Promise<WorkflowReceivedEvent> {
    await enter();
    const { key, count, record: r } = record("waitForEvent", name);
    if (r.done) return received(r.value);
    if (r.error) throw namedError(r.error.name, r.error.message);
    const stepName = `${name}-${count}`;
    if (r.deadline === undefined) {
      r.deadline = port.now() + durationMs(timeout);
      store.log({ type: "wait_started", stepName, eventType: type });
      await put(key, r);
    }
    for (;;) {
      await enter();
      // Taken and recorded in one save, so a crash keeps one or the other (W:1037-1043).
      const event = store.takeEvent(type);
      if (event) {
        r.done = true;
        r.value = event;
        store.log({ type: "wait_completed", stepName });
        await put(key, r);
        return received(event);
      }
      if (r.deadline > port.now()) {
        if ((await waitFor(port.wait(r.deadline, type, true))) !== TIMEOUT) continue;
      }
      await enter();
      const e = namedError(
        "WorkflowTimeoutError",
        `Execution timed out after ${durationMs(timeout)}ms`,
      );
      r.error = plainError(e);
      store.log({ type: "wait_timed_out", stepName });
      await put(key, r);
      throw e;
    }
  }

  // What `run()` sees thrown: errors as they cross workerd's RPC from the engine (rules.ts).
  const rethrow = (e: unknown): never => {
    throw acrossRpc(e);
  };
  return {
    do: ((...args: Parameters<typeof doStep>) =>
      doStep(...args).catch(rethrow)) as WorkflowStep["do"],
    sleep: (name, duration) => sleep(name, duration).catch(rethrow),
    sleepUntil: (name, timestamp) => sleep(name, undefined, timestamp).catch(rethrow),
    waitForEvent: ((name: string, options: { type: string; timeout?: unknown }) =>
      waitForEvent(name, options).catch(rethrow)) as WorkflowStep["waitForEvent"],
  };
}
