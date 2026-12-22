// The process loader of workerd, CellD and CellB: process code cannot be imported there (no
// `import()` of code, no eval), so each bundle runs in its own isolate, loaded through the
// runtime's Worker Loader, and the engine calls it over Workers RPC.
//
// The shim and the engine's side of its calls are core's (core/isolate.ts), shared with the
// worker-thread and Web Worker loaders. A handler's `ctx.step` runs in the loaded worker, over the
// engine's journal, clock and waits (core/step-host.ts, statewalker-fsm#474); while it only waits
// in its steps, the call rests. Its wall budget runs on (core/call-rests.ts): a rest that outlasts
// it ends the call, whose host then refuses what its code still sends, and the engine runs the
// handler again at the wake (statewalker-fsm#482); each stretch of work after a wake has the whole
// budget again (the CPU limit is the runtime's, which waits do not use).

import {
  type BundleSource,
  type CallRests,
  callRestsOf,
  callWall,
  type Entrypoint,
  isStepBudgetError,
  type LoadedProcess,
  lowerStepBudget,
  moduleOf,
  type ProcessLoader,
  readBundle,
  type StepBudget,
  StepBudgetError,
  shimSource,
  stepBudgetOf,
} from "../core/index.ts";
import { manifestLimits } from "../definitions/index.ts";

/** What a Worker Loader is given for a worker: its modules, by name, and the main one. */
export type WorkerCodeLike = {
  compatibilityDate: string;
  compatibilityFlags?: string[];
  mainModule: string;
  modules: Record<string, string>;
  /** Outbound network of the loaded worker; `null` blocks it. */
  globalOutbound?: unknown;
  /** The loaded worker's limits: CPU milliseconds per call (statewalker-fsm#115). */
  limits?: { cpuMs?: number };
};

/** A Worker Loader binding (`env.LOADER`): a worker by id, loaded once from its code. */
export type WorkerLoaderLike = {
  get(
    id: string,
    getCode: () => WorkerCodeLike | Promise<WorkerCodeLike>,
  ): { getEntrypoint(name?: string): unknown };
};

export type WorkerLoaderProcessLoaderOptions = {
  /** The Worker Loader binding. */
  loader: WorkerLoaderLike;
  /** Where the bundles are, by definition hash: built bundles or their stored files. */
  source: BundleSource;
  /** The loaded workers' compatibility date; default 2025-09-01. */
  compatibilityDate?: string;
  /** The loaded workers' outbound network: `null` (the default) blocks it. */
  globalOutbound?: unknown;
  /**
   * The step budget of every call (statewalker-fsm#115), enforced only where the runtime enforces
   * a loaded worker's `limits` (`runtimeLimits`): the CPU budget is the worker's `limits.cpuMs`,
   * the wall budget a race the call loses. Without them it is refused
   * (`StepBudgetUnsupportedError`). A process's manifest may lower it for its own calls
   * (`limits.stepWallMs`, `limits.stepCpuMs`); without them, the manifest's is not enforced either.
   */
  budget?: StepBudget;
  /**
   * Whether the runtime enforces a loaded worker's `limits` (Cloudflare's; default false).
   * workerd's open-source server (Miniflare, local development) does not: a CPU-bound call there
   * blocks the whole process, and nothing can stop it.
   */
  runtimeLimits?: boolean;
};

/** A message the runtime gives a call stopped by its worker's CPU limit. */
const CPU_EXCEEDED = /exceeded (its )?CPU|CPU time limit/i;

/**
 * The process loader of a Durable Object runtime: finds the bundle by hash, checks it
 * (`loadBundle`: known format, chart, hash) and loads its module into its own worker through the
 * Worker Loader (one worker per definition hash; its code never changes). Loaded processes are
 * cached by hash.
 */
export function workerLoaderProcessLoader(
  options: WorkerLoaderProcessLoaderOptions,
): ProcessLoader {
  const compatibilityDate = options.compatibilityDate ?? "2025-09-01";
  const enforced = options.runtimeLimits === true;
  const budget =
    options.budget || enforced
      ? stepBudgetOf(
          options.budget,
          { wall: enforced, cpu: enforced },
          "workerd without runtime limits",
        )
      : undefined;
  const cache = new Map<string, Promise<LoadedProcess>>();
  const load = async (hash: string): Promise<LoadedProcess> => {
    const bundle = await readBundle(options.source, hash);
    // Its calls run under its own budget, the host's lowered by its manifest's.
    const own = budget && lowerStepBudget(budget, manifestLimits(bundle.manifest));
    // A call stopped by its budget leaves its worker behind (it may still run): the next call
    // gets a new one.
    let generation = 0;
    let current: { generation: number; entry: Entrypoint } | undefined;
    const entryNow = () => {
      if (current?.generation !== generation) {
        const id = `fsm-process:${hash}${generation ? `:${generation}` : ""}`;
        const worker = options.loader.get(id, () => ({
          compatibilityDate,
          mainModule: "shim.js",
          modules: { "shim.js": SHIM, "process.js": bundle.module },
          globalOutbound: options.globalOutbound ?? null,
          ...(own?.cpuMs ? { limits: { cpuMs: own.cpuMs } } : {}),
        }));
        current = { generation, entry: worker.getEntrypoint() as Entrypoint };
      }
      return current.entry;
    };
    const call = (method: keyof Entrypoint, args: unknown[]) => {
      const entry = entryNow();
      const rests = callRestsOf(args);
      // Only the host's calls cross to the worker (an object's own string keys).
      const sent = rests
        ? args.map((a) => (callRestsOf([a]) ? Object.fromEntries(Object.entries(a as object)) : a))
        : args;
      const running = (entry[method] as (...a: unknown[]) => Promise<unknown>)(...sent);
      if (!own) return running;
      return budgeted(
        running,
        own,
        () => {
          generation++;
        },
        rests,
      );
    };
    const entry = new Proxy({} as Entrypoint, {
      get:
        (_, method: keyof Entrypoint) =>
        (...args: unknown[]) =>
          call(method, args),
    });
    const description = await entry.describe();
    return { bundle, module: moduleOf(entry, description) };
  };
  return {
    ...(budget ? { budget } : {}),
    load(hash) {
      let loaded = cache.get(hash);
      if (!loaded) {
        loaded = load(hash);
        loaded.catch(() => cache.delete(hash));
        cache.set(hash, loaded);
      }
      return loaded;
    },
  };
}

/**
 * A call under its budget: its worker's CPU limit stops it (the runtime's error becomes a
 * `StepBudgetError`), and a race against the wall budget abandons it. Either way the worker is
 * left behind (`abandon`). A call that rests (`rests`) past its wall budget ends with a
 * `CallSuspendedError` instead (core/call-rests.ts): its worker is kept, and its host, revoked by
 * the engine, refuses what its code still sends.
 */
async function budgeted<T>(
  running: Promise<T>,
  budget: StepBudget,
  abandon: () => void,
  rests?: CallRests,
): Promise<T> {
  let stopWall = () => {};
  const late = new Promise<never>((_, reject) => {
    stopWall = callWall(budget.wallMs, rests, reject);
  });
  running.catch(() => {});
  try {
    return await Promise.race([running, late]);
  } catch (error) {
    if (isStepBudgetError(error)) {
      abandon();
      throw error;
    }
    if (budget.cpuMs && CPU_EXCEEDED.test((error as Error)?.message ?? "")) {
      abandon();
      throw new StepBudgetError("cpu", budget.cpuMs);
    }
    throw error;
  } finally {
    stopWall();
  }
}

/** The shim: the loaded worker's main module (plain JavaScript, run in the loaded worker). */
// Its imports are the loaded worker's, not this module's: they are written as quoted lines so the
// module graph's scan (static imports start a line) does not take them for this module's.
// Its imports are the loaded worker's, not this module's: they are written as quoted lines so the
// module graph's scan (static imports start a line) does not take them for this module's.
export const SHIM = shimSource(
  [
    "// The shim of a process bundle's worker (fsm.process durable-object entry).",
    'import { WorkerEntrypoint } from "cloudflare:workers";',
    'import * as mod from "./process.js";',
  ].join("\n"),
);
