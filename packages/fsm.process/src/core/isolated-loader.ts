// The process loader that runs process code in workers and stops a call that exceeds its step
// budget (statewalker-fsm#115): worker threads on Node (node/worker-threads.ts), Web Workers in
// the browser (adapters/browser/web-workers.ts). The runtime gives the workers; this module owns
// the pool, the call protocol and the budget.
//
// Each bundle gets a pool of workers, each running the shim (isolate.ts) over the bundle's module.
// A worker runs one call at a time, so what it uses during the call is the call's own:
//   - the wall budget is a timer from the call's start to its result;
//   - the CPU budget is the worker thread's CPU time since the call's start, sampled every few
//     milliseconds (only where the runtime measures it: `IsolateRuntime.cpuMs`); time the call
//     awaits the engine (its context's files, shared data) or a timer uses no CPU;
//   - a call that exceeds either is stopped by terminating its worker, and rejects with a
//     `StepBudgetError`; the pool starts another worker for the next call.
// A call whose handler only waits in its steps (`ctx.step`'s sleeps, retry delays and event waits,
// statewalker-fsm#474) rests: its wall budget stops while it rests (its CPU budget runs on: code may
// work beside a step wait it did not await), and each stretch of work after a rest has the whole
// budget again, as each event of a Durable Object does; its worker leaves the pool's count of busy
// workers meanwhile, so resting handlers never hold up other calls of the bundle.
// Loading a bundle in a worker (starting it, the shim and the module's top-level code) is bounded
// by the larger of the calls' wall budget and LOAD_WALL_FLOOR_MS: a cold worker on a busy machine
// is the runtime's time, not the process code's (statewalker/statewalker-fsm#211).
//
// The call protocol between the engine and a worker (messages, structured-cloned):
//   engine → worker  { t: "load", shim, process }            the shim's text and the module's
//                    { t: "call", id, method, args, hosts }  hosts: arg index → function names
//                    { t: "host-result", hid, value?, error? }
//   worker → engine  { t: "loaded", error? }
//                    { t: "took", id }                       a call taken up, before any of it runs
//                    { t: "result", id, value?, error? }
//                    { t: "host", id, hid, arg, name, args } a call of a host function argument
// An error crosses as data (`{ name, message, ...own properties }`) and is thrown again.
import { bundleFiles, loadBundle, type ProcessBundle } from "../definitions/index.ts";
import type { BundleSource } from "./adapters.ts";
import { LOAD_WALL_FLOOR_MS, type StepBudget, StepBudgetError, stepBudgetOf } from "./budgets.ts";
import {
  callRestsOf,
  type Description,
  type Entrypoint,
  errorData,
  moduleOf,
  shimSource,
  errorOf as toError,
} from "./isolate.ts";
import type { LoadedProcess, ProcessLoader } from "./ports.ts";

/** One worker of a runtime, running {@link isolateWorkerSource}. */
export type IsolateWorker = {
  post(message: unknown): void;
  onMessage(handler: (message: unknown) => void): void;
  /** The worker failed or exited on its own. */
  onError(handler: (error: unknown) => void): void;
  /**
   * Called once the worker has stopped, after every message it sent was delivered (Node's `exit`
   * comes after its ports drained; an `error` may come before). Only where the runtime gives it
   * does the pool run again a call the dead worker never took up (statewalker-fsm#467).
   */
  onExit?(handler: () => void): void;
  terminate(): unknown;
};

/** What a runtime gives the loader: its workers and, where it can, their CPU time. */
export type IsolateRuntime = {
  /** The runtime's name, in errors ("the browser"). */
  name: string;
  /** A new worker. */
  spawn(): IsolateWorker;
  /** The CPU milliseconds `worker` used so far; absent where the runtime cannot measure it. */
  cpuMs?(worker: IsolateWorker): Promise<number>;
};

export type IsolatedLoaderOptions = {
  /** Where the bundles are, by definition hash: built bundles or their stored files. */
  source: BundleSource;
  /**
   * The step budget of every call; what it leaves out is DEFAULT_STEP_BUDGET's. A CPU budget on a
   * runtime that cannot measure CPU time throws a `StepBudgetUnsupportedError`.
   */
  budget?: StepBudget;
  /** Workers per bundle, each running one call at a time (default 4). */
  poolSize?: number;
  /** Milliseconds an idle worker is kept before it is terminated (default 10 s). */
  idleMs?: number;
};

/** A process loader over workers; `close()` terminates them. */
export type IsolatedLoader = ProcessLoader & {
  readonly budget: StepBudget;
  close(): Promise<void>;
};

/** How often a call's CPU time is sampled, in milliseconds. */
const CPU_SAMPLE_MS = 5;

/**
 * The script a worker runs, after the runtime's `prelude`, which defines `post(message)`,
 * `listen(handler)` (each message's data) and `urlOf(code)` (an importable URL of module text).
 */
export function isolateWorkerSource(prelude: string): string {
  return `${prelude}
let entry;
const hosts = new Map();
let nextHost = 0;
const errorData = (e) => {
  if (!(e instanceof Error)) return { name: "Error", message: String(e) };
  const out = { name: e.name, message: e.message };
  for (const [k, v] of Object.entries(e)) {
    try { out[k] = structuredClone(v); } catch {}
  }
  return out;
};
const toError = ({ name, message, ...props }) => Object.assign(new Error(message), { name }, props);
const hostOf = (id, arg, names) =>
  Object.fromEntries(names.map((name) => [name, (...args) => new Promise((resolve, reject) => {
    const hid = ++nextHost;
    hosts.set(hid, { resolve, reject });
    post({ t: "host", id, hid, arg, name, args });
  })]));
listen(async (m) => {
  if (m.t === "host-result") {
    const h = hosts.get(m.hid);
    hosts.delete(m.hid);
    if (h) m.error ? h.reject(toError(m.error)) : h.resolve(m.value);
  } else if (m.t === "load") {
    try {
      const shim = m.shim.replace('"%PROCESS%"', JSON.stringify(urlOf(m.process)));
      const mod = await import(urlOf(shim));
      entry = new mod.default();
      post({ t: "loaded" });
    } catch (e) {
      post({ t: "loaded", error: errorData(e) });
    }
  } else if (m.t === "call") {
    post({ t: "took", id: m.id });
    const args = [...m.args];
    for (const [i, names] of Object.entries(m.hosts)) args[i] = hostOf(m.id, Number(i), names);
    try {
      post({ t: "result", id: m.id, value: await entry[m.method](...args) });
    } catch (e) {
      post({ t: "result", id: m.id, error: errorData(e) });
    }
  }
});
`;
}

/**
 * The shim as a worker loads it: the bundle's module is `"%PROCESS%"`, replaced by its URL. Made
 * on first use, so a build below the shipped source's floor imports, and is refused only when it
 * loads a process into a worker (#423).
 */
let workerShim: string | undefined;
const WORKER_SHIM = () =>
  (workerShim ??= shimSource(
    ['import * as mod from "%PROCESS%";', "class WorkerEntrypoint {}"].join("\n"),
  ));

type Message = Record<string, unknown> & { t: string };

/** An object whose every property is a function: a host the worker calls back. */
const isHost = (value: unknown): value is Record<string, (...args: unknown[]) => unknown> =>
  typeof value === "object" &&
  value !== null &&
  !Array.isArray(value) &&
  Object.keys(value).length > 0 &&
  Object.values(value).every((v) => typeof v === "function");

/**
 * A call's worker died before it took the call up (statewalker-fsm#467): none of the call ran. A
 * worker that died while idle (an uncaught error a call left behind) is seen dead only once its
 * error reaches this thread: on a busy machine, after the next call was lent to it.
 */
class UntakenCallError extends Error {
  constructor(readonly failure: Error) {
    super(failure.message);
  }
}

/** One worker of a pool, loaded with its bundle, running one call at a time. */
class PooledWorker {
  private readonly worker: IsolateWorker;
  private nextId = 0;
  private current?: {
    id: number;
    hosts: Record<number, Record<string, (...args: unknown[]) => unknown>>;
    /**
     * Whether the worker took the call up: it says so before any of the call runs, so a call it
     * did not take up had no effect, wherever the worker died.
     */
    took: boolean;
    settle(error: unknown, value?: unknown): void;
  };
  private loading?: (error?: Record<string, unknown>) => void;
  alive = true;
  /** Whether its call rests (its handler only waits in its steps). */
  resting = false;
  /** Once the worker stopped, every message it sent delivered; absent where the runtime cannot tell. */
  private readonly exited?: Promise<void>;
  /** Ends the worker once it has been idle too long. */
  idleTimer?: ReturnType<typeof setTimeout>;

  constructor(
    private readonly runtime: IsolateRuntime,
    private readonly budget: StepBudget,
    /** Called once when the worker dies on its own (an error, an exit): the pool drops it. */
    private readonly onDied: (worker: PooledWorker) => void,
    /** Called when its call starts or stops resting. */
    private readonly onRest: (worker: PooledWorker) => void = () => {},
  ) {
    this.worker = runtime.spawn();
    const worker = this.worker;
    if (worker.onExit)
      this.exited = new Promise<void>((resolve) => worker.onExit?.(() => resolve()));
    this.worker.onMessage((m) => this.receive(m as Message));
    this.worker.onError((error) => this.died(error));
  }

  /** Loads the shim over the bundle's module, within the budget's wall time or the load floor. */
  load(process: string): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      const wallMs = this.budget.wallMs
        ? Math.max(this.budget.wallMs, LOAD_WALL_FLOOR_MS)
        : undefined;
      const timer = wallMs
        ? setTimeout(() => {
            this.kill();
            reject(new StepBudgetError("wall", wallMs));
          }, wallMs)
        : undefined;
      this.loading = (error) => {
        clearTimeout(timer);
        this.loading = undefined;
        error ? reject(toError(error)) : resolve();
      };
      this.worker.post({ t: "load", shim: WORKER_SHIM(), process });
    });
  }

  /** Calls the entrypoint's `method`; a budget exceeded terminates the worker. */
  async call(method: string, args: unknown[]): Promise<unknown> {
    const { wallMs, cpuMs } = this.budget;
    const measure = cpuMs && this.runtime.cpuMs ? this.runtime.cpuMs : undefined;
    /** The worker's CPU time when the call's current stretch of work started. */
    let base = measure ? await measure(this.worker) : 0;
    const id = ++this.nextId;
    const hosts: Record<number, Record<string, (...args: unknown[]) => unknown>> = {};
    const names: Record<number, string[]> = {};
    const sent = args.map((arg, i) => {
      if (!isHost(arg)) return arg;
      hosts[i] = arg;
      names[i] = Object.keys(arg);
      return null;
    });
    const rests = callRestsOf(args);
    return new Promise((resolve, reject) => {
      let wall: ReturnType<typeof setTimeout> | undefined;
      let sample: ReturnType<typeof setTimeout> | undefined;
      let unlisten: (() => void) | undefined;
      const stop = (error: StepBudgetError) => {
        if (this.current?.id !== id) return;
        this.kill();
        this.current.settle(error);
      };
      const startWall = () => {
        if (wallMs) wall = setTimeout(() => stop(new StepBudgetError("wall", wallMs)), wallMs);
      };
      /** The stretch of work the call is in, and the one `base` is the start of. */
      let stretch = 0;
      let baseOf = 0;
      /**
       * Its handler starts or stops resting. The wall budget stops while it rests; the CPU
       * budget never does (code may work on beside a step wait it did not await), and each
       * stretch of work after a rest has the whole budget again.
       */
      const rest = (resting: boolean) => {
        if (this.current?.id !== id || resting === this.resting) return;
        this.resting = resting;
        clearTimeout(wall);
        if (!resting) {
          stretch++;
          startWall();
          if (measure) {
            const at = stretch;
            void measure(this.worker)
              .catch(() => base)
              .then((cpu) => {
                if (stretch !== at) return;
                base = cpu;
                baseOf = at;
              });
          }
        }
        this.onRest(this);
      };
      this.current = {
        id,
        hosts,
        took: false,
        settle: (error, value) => {
          clearTimeout(wall);
          clearTimeout(sample);
          unlisten?.();
          this.current = undefined;
          if (this.resting) {
            this.resting = false;
            this.onRest(this);
          }
          error ? reject(error) : resolve(value);
        },
      };
      startWall();
      if (measure && cpuMs) {
        const tick = () => {
          sample = setTimeout(async () => {
            if (this.current?.id !== id) return;
            const at = stretch;
            const cpu = await measure(this.worker).catch(() => base);
            // A sample across a wake, or before the new stretch's start is known, counts nothing.
            if (stretch !== at || baseOf !== at) return tick();
            const used = cpu - base;
            if (used > cpuMs) stop(new StepBudgetError("cpu", cpuMs));
            else tick();
          }, CPU_SAMPLE_MS);
        };
        tick();
      }
      if (rests) {
        unlisten = rests.onRest(rest);
        if (rests.resting()) rest(true);
      }
      this.worker.post({ t: "call", id, method, args: sent, hosts: names });
    });
  }

  private receive(m: Message) {
    if (m.t === "loaded") return this.loading?.(m.error as Record<string, unknown> | undefined);
    const current = this.current;
    if (!current || m.id !== current.id) return;
    current.took = true;
    if (m.t === "took") return;
    if (m.t === "result") {
      return current.settle(
        m.error ? toError(m.error as Record<string, unknown>) : undefined,
        m.value,
      );
    }
    if (m.t === "host") {
      const fn = current.hosts[m.arg as number]?.[m.name as string];
      Promise.resolve()
        .then(() => {
          if (!fn) throw new Error(`unknown host call ${String(m.name)}`);
          return fn(...(m.args as unknown[]));
        })
        .then(
          (value) => this.alive && this.worker.post({ t: "host-result", hid: m.hid, value }),
          (error) =>
            this.alive &&
            this.worker.post({ t: "host-result", hid: m.hid, error: errorData(error) }),
        );
    }
  }

  private died(error: unknown) {
    if (!this.alive) return;
    // Terminated too: a Web Worker's error event does not end the worker.
    this.kill();
    const failure = error instanceof Error ? error : new Error(`the worker failed: ${error}`);
    this.loading?.(errorData(failure));
    const current = this.current;
    if (current && this.exited) {
      // Whether it took the call up is known once every message it sent is in: a result may
      // still come, too.
      void this.exited.then(() => {
        if (this.current === current)
          current.settle(current.took ? failure : new UntakenCallError(failure));
      });
    } else current?.settle(failure);
    this.onDied(this);
  }

  kill() {
    if (!this.alive) return;
    this.alive = false;
    void Promise.resolve(this.worker.terminate()).catch(() => {});
  }
}

/** The workers of one bundle: at most `size`, each lent to one call at a time. */
class Pool {
  private readonly idle: PooledWorker[] = [];
  private readonly all = new Set<PooledWorker>();
  private readonly waiting: Array<() => void> = [];
  /** Lent workers whose call rests: not counted against the pool's size. */
  private resting = 0;

  constructor(
    private readonly runtime: IsolateRuntime,
    private readonly budget: StepBudget,
    private readonly process: string,
    private readonly size: number,
    private readonly idleMs: number,
  ) {}

  private async acquire(): Promise<PooledWorker> {
    for (;;) {
      const idle = this.idle.pop();
      if (idle) {
        clearTimeout(idle.idleTimer);
        if (idle.alive) return idle;
        this.discard(idle);
        continue;
      }
      if (this.all.size - this.resting < this.size) {
        const worker = new PooledWorker(
          this.runtime,
          this.budget,
          (dead) => this.dropDead(dead),
          (w) => this.rested(w),
        );
        this.all.add(worker);
        try {
          await worker.load(this.process);
          return worker;
        } catch (error) {
          this.discard(worker);
          throw error;
        }
      }
      await new Promise<void>((resolve) => this.waiting.push(resolve));
    }
  }

  /** A lent worker's call started or stopped resting: a resting one frees its place. */
  private rested(worker: PooledWorker) {
    this.resting += worker.resting ? 1 : -1;
    if (worker.resting) this.waiting.shift()?.();
  }

  private release(worker: PooledWorker) {
    // Beyond the pool's size (it grew while calls rested): not kept.
    if (!worker.alive || this.all.size - this.resting > this.size) this.discard(worker);
    else {
      this.idle.push(worker);
      worker.idleTimer = setTimeout(() => {
        const at = this.idle.indexOf(worker);
        if (at >= 0) this.idle.splice(at, 1);
        this.discard(worker);
      }, this.idleMs);
      // An idle worker's timer does not keep a process alive (Node).
      (worker.idleTimer as { unref?: () => void }).unref?.();
    }
    this.waiting.shift()?.();
  }

  /** A worker that died on its own leaves the pool at once, idle or lent. */
  private dropDead(worker: PooledWorker) {
    clearTimeout(worker.idleTimer);
    const at = this.idle.indexOf(worker);
    if (at >= 0) this.idle.splice(at, 1);
    if (this.all.delete(worker)) this.waiting.shift()?.();
  }

  private discard(worker: PooledWorker) {
    worker.kill();
    this.all.delete(worker);
    this.waiting.shift()?.();
  }

  /**
   * Runs a call on a worker of the pool. A call whose worker died before it took the call up
   * runs once more, on another worker (statewalker-fsm#467): none of it ran, so nothing of it (a
   * write, an agent call, a job) can run twice. A call the worker took up and did not answer
   * fails, as does a run the budget stops. Each run has the whole budget.
   */
  async call(method: string, args: unknown[]): Promise<unknown> {
    for (let again = true; ; again = false) {
      const worker = await this.acquire();
      try {
        return await worker.call(method, args);
      } catch (error) {
        if (!(error instanceof UntakenCallError)) throw error;
        if (!again) throw error.failure;
      } finally {
        this.release(worker);
      }
    }
  }

  close() {
    for (const worker of this.all) {
      clearTimeout(worker.idleTimer);
      worker.kill();
    }
    this.all.clear();
    this.idle.length = 0;
  }
}

/** The bundle a source holds for `hash`, checked (`loadBundle`: known format, chart, hash). */
export async function readBundle(source: BundleSource, hash: string): Promise<ProcessBundle> {
  const found = await source(hash);
  if (!found) throw new Error(`no process bundle ${hash}`);
  const files =
    "manifest" in found && typeof found.manifest === "object"
      ? bundleFiles(found as ProcessBundle)
      : (found as Record<string, string>);
  return loadBundle(files, { hash });
}

/**
 * A process loader whose code runs in `runtime`'s workers, each call within the step budget
 * (`options.budget`). Loaded processes are cached by hash.
 */
export function isolatedLoader(
  runtime: IsolateRuntime,
  options: IsolatedLoaderOptions,
): IsolatedLoader {
  const budget = stepBudgetOf(
    options.budget,
    { wall: true, cpu: runtime.cpuMs !== undefined },
    runtime.name,
  );
  const size = options.poolSize ?? 4;
  const pools = new Set<Pool>();
  const cache = new Map<string, Promise<LoadedProcess>>();
  const load = async (hash: string): Promise<LoadedProcess> => {
    const bundle = await readBundle(options.source, hash);
    const pool = new Pool(runtime, budget, bundle.module, size, options.idleMs ?? 10_000);
    pools.add(pool);
    const entry = new Proxy({} as Entrypoint, {
      get:
        (_, method: string) =>
        (...args: unknown[]) =>
          pool.call(method, args),
    });
    const description = (await entry.describe()) as Description;
    return { bundle, module: moduleOf(entry, description) };
  };
  return {
    budget,
    load(hash) {
      let loaded = cache.get(hash);
      if (!loaded) {
        loaded = load(hash);
        loaded.catch(() => cache.delete(hash));
        cache.set(hash, loaded);
      }
      return loaded;
    },
    async close() {
      for (const pool of pools) pool.close();
      pools.clear();
      cache.clear();
    },
  };
}
