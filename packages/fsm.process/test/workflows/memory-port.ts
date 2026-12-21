// A step port in memory over a manual clock: the step runtime's tests drive time themselves.
import {
  createWorkflowStep,
  type StepPort,
  type StepRecord,
  type StepStore,
  type StoredEvent,
  type WorkflowStep,
  type WorkflowStepEvent,
} from "../../src/workflows/index.ts";

type Journal = {
  records: Record<string, StepRecord>;
  events: StoredEvent[];
  log: WorkflowStepEvent[];
};
type Waiter = { at: number; type?: string; wake(why: "timeout" | "event"): void };

/**
 * A durable journal kept in memory. `load` gives a store over a copy of what was saved, as a run
 * (or a restarted host) finds it; its `save` copies it back.
 */
export function memoryJournal() {
  let saved: Journal = { records: {}, events: [], log: [] };
  let live: Journal | undefined;
  return {
    load(): StepStore & { readonly logged: WorkflowStepEvent[] } {
      const state = structuredClone(saved);
      live = state;
      return {
        records: state.records,
        takeEvent(type) {
          const i = state.events.findIndex((e) => e.type === type);
          return i < 0 ? undefined : state.events.splice(i, 1)[0];
        },
        log(event) {
          state.log.push(structuredClone(event));
        },
        async save() {
          saved = structuredClone(state);
        },
        get logged() {
          return state.log;
        },
      };
    },
    /** Buffers an event, durably and in the live run's store. */
    send(event: StoredEvent) {
      saved.events.push(structuredClone(event));
      live?.events.push(structuredClone(event));
    },
    get saved() {
      return saved;
    },
  };
}

/**
 * A port over `journal` and a manual clock; `advance` fires due waits. `make` gives the step API
 * over the port (the step runtime's own by default).
 */
export function memoryPort(
  journal: ReturnType<typeof memoryJournal>,
  start = 0,
  make: (port: StepPort) => WorkflowStep = createWorkflowStep,
  options: { remote?: boolean } = {},
) {
  let time = start;
  const waiters = new Set<Waiter>();
  const controller = new AbortController();
  const store = journal.load();
  /**
   * `remote`: as a port across an isolate sees it. Its take answers asynchronously, and its clock
   * is the host's as of the last answer (a take, a save, a wait, `enter` or `sync`).
   */
  let seen = start;
  const answered = <T>(value: T): T => {
    seen = time;
    return value;
  };
  const remote: Partial<StepPort> = {
    enter: async () => answered(undefined),
    sync: async () => answered(undefined),
  };
  const remoteStore = {
    get records() {
      return store.records;
    },
    takeEvent: async (type: string) => answered(store.takeEvent(type)),
    log: (event: WorkflowStepEvent) => store.log(event),
    save: async () => answered(await store.save()),
  };
  const port: StepPort = {
    store: options.remote ? remoteStore : store,
    now: () => (options.remote ? seen : time),
    ...(options.remote ? remote : {}),
    signal: controller.signal,
    wait(at, type) {
      let waiter!: Waiter;
      const promise = new Promise<"timeout" | "event">((resolve, reject) => {
        waiter = { at, type, wake: resolve };
        if (controller.signal.aborted) reject(controller.signal.reason);
        controller.signal.addEventListener("abort", () => reject(controller.signal.reason), {
          once: true,
        });
      });
      waiters.add(waiter);
      return { promise: promise.then(answered), cancel: () => waiters.delete(waiter) };
    },
  };
  const settle = async () => {
    for (let i = 0; i < 5; i++) await new Promise((r) => setTimeout(r, 0));
  };
  return {
    port,
    store,
    step: make(port),
    settle,
    /** Moves time by `ms`, waking each due wait in time order, letting the code run in between. */
    async advance(ms: number) {
      const end = time + ms;
      for (;;) {
        await settle();
        const due = [...waiters].filter((w) => w.at <= end).sort((a, b) => a.at - b.at)[0];
        if (!due) break;
        time = Math.max(time, due.at);
        waiters.delete(due);
        due.wake("timeout");
      }
      time = end;
      await settle();
    },
    /** Sends an event and wakes one wait for its type. */
    async send(type: string, payload: unknown) {
      journal.send({ type, payload, timestamp: time });
      for (const w of waiters) {
        if (w.type === type) {
          waiters.delete(w);
          w.wake("event");
          break;
        }
      }
      await settle();
    },
    /** Ends the run: its waits reject, its steps throw WorkflowAbortedError. */
    abort: () => controller.abort(new Error("the run ended")),
    get time() {
      return time;
    },
  };
}

/** The log without its noise: what the conformance tests compare. */
export const types = (log: WorkflowStepEvent[]) => log.map((e) => `${e.type} ${e.stepName}`);
