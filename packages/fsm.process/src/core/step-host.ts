// The step API (`ctx.step`) of a handler run in another isolate (statewalker/statewalker-fsm#474):
// a Worker Loader's worker on workerd, a worker of the isolated pool (isolated-loader.ts). The
// step runtime (workflows/steps.ts) runs there, next to the code, generated from its own source;
// the engine serves it a port over the handler's calls (isolate.ts' host, call "step"):
//   - the visit's journal store: its records (fetched once), `take` (an event, reserved until the
//     save that records it, step-journal.ts), `save` (the records changed and the log since);
//   - the engine's clock: every answer carries `now`, which the isolate's port reads until the
//     next answer (`sync` asks for one after the code ran);
//   - waits on the engine's `step` timer (`wait`, `cancel`), and whether the handler rests:
//     `begin`/`end` count its step calls in flight, as for a handler in the engine's isolate;
//   - the visit's abort: every answer says whether it was aborted, which aborts the isolate's
//     signal; a wait it ended answers `aborted`.
// A step's journal is written through the engine before its effect runs (write-ahead): a call the
// isolated pool runs again is one its dead worker never took up, so none of its steps ran
// (statewalker-fsm#467).
import {
  type StepPort,
  type StepRecord,
  type StepStore,
  type StepWait,
  type StoredEvent,
  stepRuntimeSource,
  type WorkflowStep,
  type WorkflowStepEvent,
} from "../workflows/index.ts";

/**
 * The key of a handler context's step host (engine-side only): a process loader that runs
 * handlers elsewhere serves the handler's steps through it.
 */
export const STEP_HOST: unique symbol = Symbol("step host");

/** What the engine gives a handler's step API, wherever it runs. */
export type StepHost = {
  /** The visit's journal store (`release` drops the events it took and did not save). */
  store(): Promise<StepStore & { release?(): void }>;
  now(): number;
  wait(at: number, type?: string, rest?: boolean): StepWait;
  signal: AbortSignal;
  /** A step call starts / ends: the handler rests while every call in flight only waits. */
  begin(): void;
  end(): void;
  /** Whether the handler rests now, and a listener of its changes (removed by the result). */
  resting(): boolean;
  onRest(listener: (resting: boolean) => void): () => void;
};

/** An answer of the engine to a step call: its value, the engine's time, the visit's abort. */
export type StepAnswer = { value?: unknown; now: number; aborted: boolean };

/** The step calls an isolate makes: each one's name and arguments. */
export type StepOp =
  | ["begin"]
  | ["end"]
  | ["sync"]
  | ["records"]
  | ["take", string]
  | ["save", Record<string, StepRecord>, WorkflowStepEvent[]]
  | ["wait", number, number, string | undefined, boolean]
  | ["cancel", number];

/**
 * The engine's side of a handler's step calls from another isolate, for one call of the handler:
 * `close` ends what the call left (its waits, its calls counted in flight, its taken events).
 */
export function stepHostCalls(host: StepHost) {
  let store: Promise<StepStore & { release?(): void }> | undefined;
  const storeOf = () => {
    store ??= host.store();
    return store;
  };
  /** The waits in flight, by the isolate's id: each one's cancel answers it `cancelled`. */
  const waits = new Map<number, { wait: StepWait; cancelled(): void }>();
  let calls = 0;
  const ops = {
    begin() {
      calls++;
      host.begin();
    },
    end() {
      if (calls === 0) return;
      calls--;
      host.end();
    },
    sync() {},
    async records() {
      return structuredClone((await storeOf()).records);
    },
    async take(type: string) {
      return (await storeOf()).takeEvent(type);
    },
    async save(records: Record<string, StepRecord>, log: WorkflowStepEvent[]) {
      const s = await storeOf();
      Object.assign(s.records, records);
      for (const event of log) s.log(event);
      await s.save();
    },
    async wait(id: number, at: number, type: string | undefined, rest: boolean) {
      const wait = host.wait(at, type, rest);
      const cancelled = new Promise<"cancelled">((resolve) => {
        waits.set(id, { wait, cancelled: () => resolve("cancelled") });
      });
      try {
        return await Promise.race([wait.promise, cancelled]);
      } catch {
        return "aborted";
      } finally {
        waits.delete(id);
      }
    },
    cancel(id: number) {
      const w = waits.get(id);
      w?.wait.cancel();
      w?.cancelled();
    },
  } satisfies Record<StepOp[0], (...args: never[]) => unknown>;
  return {
    async call(...[op, ...args]: StepOp): Promise<StepAnswer> {
      const fn = ops[op] as (...a: unknown[]) => unknown;
      if (!fn) throw new Error(`unknown step call ${op}`);
      const value = await fn(...args);
      return { value, now: host.now(), aborted: host.signal.aborted };
    },
    /** Ends what the handler's call left: its waits, its step calls, its unsaved takes. */
    close() {
      for (const id of [...waits.keys()]) ops.cancel(id);
      while (calls > 0) ops.end();
      void store?.then((s) => s.release?.());
    },
  };
}

/**
 * The step API of a handler in another isolate over `call` (the engine's step calls, answering
 * {@link StepAnswer}) and `make` (the step runtime over a port, `workflowStep`), from the engine's
 * time `now` when the handler was called. Self-contained: it is shipped as source
 * (`stepHostSource`), with the constraints of definitions/trigger-api.ts.
 */
export function remoteStepWith(
  call: (...op: StepOp) => Promise<StepAnswer>,
  make: (port: StepPort) => WorkflowStep,
  now: number,
): WorkflowStep {
  const controller = new AbortController();
  const state = {
    now,
    waits: 0,
    log: [] as WorkflowStepEvent[],
    dirty: new Set<string>(),
    step: undefined as Promise<WorkflowStep> | undefined,
  };
  const io = {
    /** A step call: its answer's time and abort are taken in, its value returned. */
    async ask(...op: StepOp): Promise<unknown> {
      const answer = await call(...op);
      state.now = answer.now;
      if (answer.aborted && !controller.signal.aborted) controller.abort();
      return answer.value;
    },
    /** The runtime over a port to the engine, once the visit's records are in. */
    async step(): Promise<WorkflowStep> {
      const raw = (await io.ask("records")) as Record<string, StepRecord>;
      // The records the runtime sets are the ones the next save sends.
      const records = new Proxy(raw, {
        set(target, key, value) {
          target[key as string] = value;
          state.dirty.add(key as string);
          return true;
        },
      });
      const store: StepStore = {
        records,
        takeEvent(type) {
          return io.ask("take", type) as Promise<StoredEvent | undefined>;
        },
        log(event) {
          state.log.push(structuredClone(event));
        },
        async save() {
          const changed: Record<string, StepRecord> = {};
          for (const key of state.dirty) changed[key] = raw[key];
          state.dirty.clear();
          await io.ask("save", changed, state.log.splice(0));
        },
      };
      const port: StepPort = {
        store,
        now() {
          return state.now;
        },
        signal: controller.signal,
        wait(at, type, rest) {
          const id = ++state.waits;
          const promise = io.ask("wait", id, at, type, rest === true).then((why) => {
            if (why === "aborted" || why === "cancelled") throw new Error(`the wait was ${why}`);
            return why as "timeout" | "event";
          });
          return {
            promise,
            cancel() {
              io.ask("cancel", id).catch(() => {});
            },
          };
        },
        async enter() {
          await io.ask("sync");
        },
        async sync() {
          await io.ask("sync");
        },
      };
      return make(port);
    },
    /** A step call of the code, counted in flight by the engine while it runs. */
    async run(method: keyof WorkflowStep, args: unknown[]): Promise<unknown> {
      await io.ask("begin");
      try {
        state.step ??= io.step();
        const step = await state.step;
        return await (step[method] as (...a: unknown[]) => Promise<unknown>)(...args);
      } finally {
        io.ask("end").catch(() => {});
      }
    },
  };
  const api = {
    do(...args: unknown[]) {
      return io.run("do", args);
    },
    sleep(...args: unknown[]) {
      return io.run("sleep", args);
    },
    sleepUntil(...args: unknown[]) {
      return io.run("sleepUntil", args);
    },
    waitForEvent(...args: unknown[]) {
      return io.run("waitForEvent", args);
    },
  };
  return api as unknown as WorkflowStep;
}

/** A function's own source, bound to `name` (a build may have renamed the function). */
const defined = (name: string, fn: (...args: never[]) => unknown) =>
  `const ${name} = (${fn.toString()});\n`;

/**
 * The source of a handler's step API in an isolate that cannot import this module: it defines
 * `remoteStep(call, now)` ({@link remoteStepWith} over the generated step runtime).
 */
export function stepHostSource(): string {
  return (
    stepRuntimeSource() +
    defined("__remoteStepWith", remoteStepWith) +
    "const remoteStep = (call, now) => __remoteStepWith(call, workflowStep, now);\n"
  );
}
