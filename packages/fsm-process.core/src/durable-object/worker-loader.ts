// The process loader of workerd, CellD and CellB: process code cannot be imported there (no
// `import()` of code, no eval), so each bundle runs in its own isolate, loaded through the
// runtime's Worker Loader, and the engine calls it over Workers RPC.
//
// The loaded worker holds the bundle's module and a shim (SHIM below, plain JavaScript run in the
// loaded worker). For each call of a trigger or handler the engine sends a description of the
// state context (state, visit, item, a copy of the variables, the time) and a host of function
// stubs; the shim rebuilds a local context from them:
//   - async calls (files, shared, spawn, ask, action) go to the host and wait for its answer;
//   - fire-and-forget calls (propose, show, log) are tracked, and every result (a return, the next
//     proposal of a generator) waits for them first, so a result never overtakes them;
//   - the variables are local: every call to the host and every result carries what changed
//     since (a diff by top-level key), which the engine applies in place to its variables. Changes
//     the engine makes to the variables while a call runs are not seen by that call;
//   - the engine's signal cannot cross RPC: the shim's own AbortController is aborted by a stub
//     the engine calls when its signal aborts;
//   - a generator trigger is pulled by the engine (a remote iterator), so the engine stops it
//     when its visit ends, as it does a local one;
//   - a handler's cleanup comes back as a function stub.
import type {
  BundleSource,
  Child,
  LoadedProcess,
  ProcessLoader,
  ProcessModule,
  StateContext,
  StateHandler,
  Trigger,
} from "../core/index.ts";
import { bundleFiles, loadBundle, type ProcessBundle } from "../definitions/index.ts";

/** What a Worker Loader is given for a worker: its modules, by name, and the main one. */
export type WorkerCodeLike = {
  compatibilityDate: string;
  compatibilityFlags?: string[];
  mainModule: string;
  modules: Record<string, string>;
  /** Outbound network of the loaded worker; `null` blocks it. */
  globalOutbound?: unknown;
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
};

/**
 * PROTOTYPE (statewalker-fsm#107, candidate b): how a call that waits on an open request or a
 * child's end behaves. `mode: "park"`: the host answers `{ parked }` at once, the loaded call
 * returns, and the engine waits locally; then it continues the loaded call (while it still holds
 * its session, for `holdMs`) or runs the trigger again (replay). `mode: "hold"`: as before.
 */
export const PARK_CONFIG = { mode: "park" as "park" | "hold", holdMs: 0, graceMs: 20, noAbort: true };
export const PARK_METRICS = { runs: 0, parks: 0, resumes: 0, reruns: 0, skippedYields: 0 };

/** The shim's names for the module's exports. */
type Description = { triggers: string[]; handlers: Record<string, string[]> };

/** What changed in the variables: keys set (to their new value) and keys deleted. */
type VariablesDiff = { set: Record<string, unknown>; del: string[] } | undefined;

/** An RPC stub of a function: callable, and disposed by whoever received it. */
type FunctionStub<F extends (...args: never[]) => unknown> = F & { [Symbol.dispose]?(): void };

type RemoteIterator = {
  next(): Promise<{ done: boolean; value?: unknown; vars?: VariablesDiff }>;
  return(): Promise<{ vars?: VariablesDiff }>;
  [Symbol.dispose]?(): void;
};

type Entrypoint = {
  describe(): Promise<Description>;
  run(
    kind: "trigger" | "handler",
    layer: string | null,
    key: string,
    context: unknown,
    host: unknown,
  ): Promise<{
    vars?: VariablesDiff;
    value?: unknown;
    iter?: RemoteIterator;
    cleanup?: FunctionStub<() => Promise<VariablesDiff>>;
  }>;
};

const dispose = (stub: { [Symbol.dispose]?(): void } | undefined) => {
  try {
    stub?.[Symbol.dispose]?.();
  } catch {
    // Already disposed.
  }
};

/** Applies a diff of the shim's variables to the engine's, in place. */
function applyDiff(variables: Record<string, unknown>, diff: VariablesDiff) {
  if (!diff) return;
  Object.assign(variables, diff.set);
  for (const key of diff.del) delete variables[key];
}

/** The host a call's shim reaches the engine's context through. */
const PARKED = Symbol("parked");
function hostOf(ctx: StateContext, spawned: Child[] = []) {
  const children = new Map<string, Child>();
  let spawnCall = 0;
  let parkedOn: Promise<unknown> | undefined;
  // Answers at once when `p` settles within the grace time; else parks on it.
  const park = async (p: Promise<unknown>) => {
    const settled = p.then(
      (value) => ({ value }),
      (error) => ({ error }),
    );
    settled.catch(() => {});
    const r = await Promise.race([
      settled,
      new Promise<undefined>((r) => setTimeout(() => r(undefined), PARK_CONFIG.graceMs)),
    ]);
    if (!r) {
      parkedOn = p;
      return PARKED;
    }
    if ("error" in r) throw r.error;
    return r.value;
  };
  const apply = (diff: VariablesDiff) => applyDiff(ctx.variables, diff);
  const calls: Record<string, (...args: never[]) => unknown> = {
    propose: (p: Parameters<StateContext["propose"]>[0]) => ctx.propose(p),
    show: (key: string, content: Parameters<StateContext["show"]>[1]) => ctx.show(key, content),
    log: (message: string, data?: Record<string, unknown>) => ctx.log(message, data),
    "files.read": (path: string) => ctx.files.read(path),
    "files.write": (path: string, content: string) => ctx.files.write(path, content),
    "files.exists": (path: string) => ctx.files.exists(path),
    "files.remove": (path: string) => ctx.files.remove(path),
    "shared.read": (path: string) => ctx.shared.read(path),
    "shared.write": (path: string, content: string, options?: { version?: string }) =>
      ctx.shared.write(path, content, options),
    spawn: async (process: string, parameters?: Record<string, unknown>, item?: unknown) => {
      // A re-run of the call within the same visit gets back the children it spawned, call by
      // call (the engine counts a visit's spawns; only a restored visit starts again from 0).
      const n = spawnCall++;
      const child = spawned[n] ?? (spawned[n] = await ctx.spawn(process, parameters, item));
      children.set(child.instance, child);
      return { instance: child.instance, process: child.process };
    },
    childFinished: (instance: string) => {
      const child = children.get(instance);
      if (!child) throw new Error(`no child ${instance} spawned by this call`);
      return child.finished;
    },
    ask: (id: string, overrides?: Parameters<StateContext["ask"]>[1]) => ctx.ask(id, overrides),
    "ask.park": (id: string, overrides?: Parameters<StateContext["ask"]>[1]) =>
      park(ctx.ask(id, overrides)),
    "childFinished.park": (instance: string) => {
      const child = children.get(instance);
      if (!child) throw new Error(`no child ${instance} spawned by this call`);
      return park(child.finished);
    },
    action: (name: string, options?: Parameters<StateContext["action"]>[1]) =>
      ctx.action(name, options),
  };
  return {
    apply,
    parkedOn: () => parkedOn,
    host: {
      /**
       * Every call carries the variables' diff since the shim's last call. It answers
       * `{ value }`, or `{ error }` with the error's own properties (an error's `code`, like a
       * shared write's `stale`, does not cross RPC by itself): the shim throws it again.
       */
      async call(diff: VariablesDiff, name: string, ...args: unknown[]) {
        apply(diff);
        try {
          const fn = calls[name];
          if (!fn) throw new Error(`unknown context call ${name}`);
          const value = await (fn as (...a: unknown[]) => unknown)(...args);
          if (value === PARKED) return { parked: true };
          return { value };
        } catch (error) {
          return { error: errorData(error) };
        }
      },
      /** The shim's abort: called (not awaited) once the engine's signal aborts. */
      setAbort(abort: FunctionStub<() => Promise<void>>) {
        const held = (abort as unknown as { dup?(): typeof abort }).dup?.() ?? abort;
        const fire = () => {
          held()
            .catch(() => {})
            .finally(() => dispose(held));
        };
        if (ctx.signal.aborted) fire();
        else ctx.signal.addEventListener("abort", fire, { once: true });
      },
    },
  };
}

/** An error as data: its name, message and own (cloneable) properties. */
function errorData(error: unknown): Record<string, unknown> {
  if (!(error instanceof Error)) return { name: "Error", message: String(error) };
  const data: Record<string, unknown> = { name: error.name, message: error.message };
  for (const [key, value] of Object.entries(error)) {
    try {
      data[key] = structuredClone(value);
    } catch {
      // Not cloneable: left out.
    }
  }
  return data;
}

function describeContext(ctx: StateContext) {
  return {
    state: ctx.state,
    visit: ctx.visit,
    item: ctx.item,
    variables: ctx.variables,
    now: ctx.now(),
    noAbort: PARK_CONFIG.noAbort,
  };
}

type Stage = {
  vars?: VariablesDiff;
  parked?: boolean;
  done?: boolean;
  value?: unknown;
  cleanup?: FunctionStub<() => Promise<VariablesDiff>>;
  session?: Session;
};
type Session = {
  next(): Promise<Stage>;
  abort(): Promise<void>;
  resume(outcome: { value?: unknown; error?: Record<string, unknown> }): Promise<Stage>;
  return(): Promise<{ vars?: VariablesDiff }>;
  [Symbol.dispose]?(): void;
};

/**
 * Runs a trigger or handler in the loaded worker, yielding its proposals; returns its cleanup.
 * A call parked on an open request ends: the engine waits for the answer here (no RPC in
 * flight, no stub held unless `holdMs`), then continues the held session or runs the call again,
 * skipping the proposals already yielded (replay).
 */
async function* drive(
  entry: Entrypoint,
  kind: "trigger" | "handler",
  layer: string | null,
  key: string,
  ctx: StateContext,
): AsyncGenerator<unknown, Stage["cleanup"]> {
  let delivered = 0;
  const spawned: Child[] = [];
  for (let attempt = 0; ; attempt++) {
    const { apply, host, parkedOn } = hostOf(ctx, spawned);
    PARK_METRICS.runs++;
    if (attempt) PARK_METRICS.reruns++;
    let stage = (await entry.run(kind, layer, key, describeContext(ctx), host)) as Stage;
    let session = stage.session;
    const onAbort = () => void session?.abort().catch(() => {});
    ctx.signal.addEventListener("abort", onAbort, { once: true });
    let skip = delivered;
    let finished = false;
    try {
      for (;;) {
        apply(stage.vars);
        if (stage.parked) {
          PARK_METRICS.parks++;
          let timer: ReturnType<typeof setTimeout> | undefined;
          if (!PARK_CONFIG.holdMs) {
            dispose(session);
            session = undefined;
          } else {
            timer = setTimeout(() => {
              dispose(session);
              session = undefined;
            }, PARK_CONFIG.holdMs);
          }
          const waited = parkedOn() as Promise<unknown>;
          const outcome = await new Promise<
            { value?: unknown; error?: Record<string, unknown> } | undefined
          >((resolve) => {
            waited.then(
              (value) => resolve({ value }),
              (error) => resolve({ error: errorData(error) }),
            );
            if (ctx.signal.aborted) resolve(undefined);
            ctx.signal.addEventListener("abort", () => resolve(undefined), { once: true });
          });
          if (timer) clearTimeout(timer);
          if (!outcome) return undefined; // The visit ended while parked.
          if (session) {
            PARK_METRICS.resumes++;
            stage = await session.resume(outcome);
            continue;
          }
          break; // Run it again.
        }
        if (stage.done) {
          finished = true;
          if (stage.value !== undefined && skip <= 0) yield stage.value;
          return stage.cleanup;
        }
        if (skip > 0) {
          skip--;
          PARK_METRICS.skippedYields++;
        } else {
          delivered++;
          yield stage.value;
        }
        stage = await (session as Session).next();
      }
    } finally {
      if (session && !finished && !stage.parked) {
        try {
          apply((await session.return()).vars);
        } catch {
          // The loaded worker is gone: nothing to stop.
        }
      }
      ctx.signal.removeEventListener("abort", onAbort);
      dispose(session);
    }
  }
}

function moduleOf(entry: Entrypoint, description: Description): ProcessModule {
  const trigger =
    (key: string): Trigger =>
    (ctx) => ({
      [Symbol.asyncIterator]: () => {
        const it = drive(entry, "trigger", null, key, ctx);
        return {
          async next() {
            const r = await it.next();
            return r.done ? { done: true, value: undefined } : { done: false, value: r.value as string };
          },
          async return() {
            await it.return(undefined);
            return { done: true, value: undefined };
          },
        };
      },
    });
  const handler =
    (layer: string, key: string): StateHandler =>
    async (ctx) => {
      const it = drive(entry, "handler", layer, key, ctx);
      let r = await it.next();
      while (!r.done) r = await it.next();
      const cleanup = r.value;
      if (!cleanup) return;
      return async () => {
        try {
          applyDiff(ctx.variables, await cleanup());
        } finally {
          dispose(cleanup);
        }
      };
    };
  return {
    triggers: Object.fromEntries(description.triggers.map((k) => [k, trigger(k)])),
    handlers: Object.fromEntries(
      Object.entries(description.handlers).map(([layer, keys]) => [
        layer,
        Object.fromEntries(keys.map((k) => [k, handler(layer, k)])),
      ]),
    ),
    // Scripted stand-ins are data for the agent adapter, run inside the loaded worker later.
    scripted: {},
  };
}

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
  const cache = new Map<string, Promise<LoadedProcess>>();
  const load = async (hash: string): Promise<LoadedProcess> => {
    const found = await options.source(hash);
    if (!found) throw new Error(`no process bundle ${hash}`);
    const files =
      "manifest" in found && typeof found.manifest === "object"
        ? bundleFiles(found as ProcessBundle)
        : (found as Record<string, string>);
    const bundle = await loadBundle(files, { hash });
    const worker = options.loader.get(`fsm-process:${hash}`, () => ({
      compatibilityDate,
      mainModule: "shim.js",
      modules: { "shim.js": SHIM, "process.js": bundle.module },
      globalOutbound: options.globalOutbound ?? null,
    }));
    const entry = worker.getEntrypoint() as Entrypoint;
    const description = await entry.describe();
    return { bundle, module: moduleOf(entry, description) };
  };
  return {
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

/** The shim: the loaded worker's main module (plain JavaScript, run in the loaded worker). */
// Its imports are the loaded worker's, not this module's: they are written as quoted lines so the
// module graph's scan (static imports start a line) does not take them for this module's.
export const SHIM =
  [
    "// The shim of a process bundle's worker (fsm-process.core durable-object entry).",
    'import { RpcTarget, WorkerEntrypoint } from "cloudflare:workers";',
    'import * as mod from "./process.js";',
    "",
  ].join("\n") +
  `
const triggers = mod.triggers ?? {};
const handlers = mod.handlers ?? {};
const isIterable = (v) =>
  typeof v === "object" && v !== null && (Symbol.asyncIterator in v || Symbol.iterator in v);

// What changed in the variables since the last call: top-level keys set or deleted.
function differ(vars) {
  const base = {};
  for (const k of Object.keys(vars)) base[k] = JSON.stringify(vars[k]);
  return () => {
    let out;
    for (const k of Object.keys(vars)) {
      const j = JSON.stringify(vars[k]);
      if (j !== base[k]) {
        out ??= { set: {}, del: [] };
        out.set[k] = vars[k];
        base[k] = j;
      }
    }
    for (const k of Object.keys(base)) {
      if (!(k in vars)) {
        out ??= { set: {}, del: [] };
        out.del.push(k);
        delete base[k];
      }
    }
    return out;
  };
}

const PARK = Symbol("park");
class Session extends RpcTarget {
  constructor(advance, settle, stop, release, abortNow) {
    super();
    this.abortNow = abortNow;
    this.advance = advance;
    this.settle = settle;
    this.stop = stop;
    this.release = release;
  }
  next() { return this.advance(); }
  abort() { this.abortNow(); }
  resume(outcome) { this.settle(outcome); return this.advance(); }
  async return() { try { return await this.stop(); } finally { this.release(); } }
  [Symbol.dispose]() { this.release(); }
}

export default class extends WorkerEntrypoint {
  describe() {
    return {
      triggers: Object.keys(triggers).filter((k) => typeof triggers[k] === "function"),
      handlers: Object.fromEntries(
        Object.entries(handlers).map(([layer, h]) => [
          layer,
          Object.keys(h).filter((k) => typeof h[k] === "function"),
        ]),
      ),
    };
  }

  async run(kind, layer, key, d, hostParam) {
    // Parameters are disposed when this call returns: keep what code may still call later.
    const host = { call: hostParam.call.dup(), setAbort: hostParam.setAbort.dup() };
    const aborted = new AbortController();
    const vars = d.variables;
    const diff = differ(vars);
    const pending = new Set();
    const track = (p) => {
      pending.add(p);
      p.catch(() => {}).finally(() => pending.delete(p));
      return p;
    };
    const flush = async () => {
      while (pending.size) await Promise.allSettled([...pending]);
    };
    const call = (name, ...args) =>
      host.call(diff(), name, ...args).then((r) => {
        if (!r.error) return r.value;
        const { name: errorName, message, ...props } = r.error;
        throw Object.assign(new Error(message), { name: errorName }, props);
      });
    const send = (name, ...args) => track(call(name, ...args));
    // Parking: an open request answers { parked }; the code's await stays pending here, and the
    // call's current stage ends as parked. resume() settles it (only while this call lives).
    let parkSignal;
    let parkPromise = new Promise((r) => { parkSignal = r; });
    let settle = () => {};
    const parkable = (name, ...args) =>
      host.call(diff(), name, ...args).then((r) => {
        if (r.parked) {
          return new Promise((res, rej) => {
            settle = (o) => {
              settle = () => {};
              if (!o.error) return res(o.value);
              const { name: errorName, message, ...props } = o.error;
              rej(Object.assign(new Error(message), { name: errorName }, props));
            };
            const signal = parkSignal;
            parkPromise = new Promise((r) => { parkSignal = r; });
            signal(PARK);
          });
        }
        if (!r.error) return r.value;
        const { name: errorName, message, ...props } = r.error;
        throw Object.assign(new Error(message), { name: errorName }, props);
      });
    // Calls that may wait long (a child's end): results do not wait for them, the stubs do.
    const lingering = new Set();
    const linger = (p) => {
      lingering.add(p);
      p.catch(() => {}).finally(() => lingering.delete(p));
      return p;
    };
    const fire = (name, ...args) => {
      send(name, ...args);
    };
    let released = false;
    const release = () => {
      if (released) return;
      released = true;
      flush()
        .then(() => Promise.allSettled([...lingering]))
        .finally(() => {
          host.call[Symbol.dispose]();
          host.setAbort[Symbol.dispose]();
        });
    };
    const started = Date.now();
    const ctx = {
      state: d.state,
      visit: d.visit,
      item: d.item,
      variables: vars,
      signal: aborted.signal,
      files: {
        read: (p) => send("files.read", p),
        write: (p, c) => send("files.write", p, c),
        exists: (p) => send("files.exists", p),
        remove: (p) => send("files.remove", p),
      },
      shared: {
        read: (p) => send("shared.read", p),
        write: (p, c, o) => send("shared.write", p, c, o),
      },
      propose: (p) => fire("propose", p),
      show: (k, c) => fire("show", k, c),
      log: (m, data) => fire("log", m, data),
      async spawn(process, parameters, item) {
        const c = await send("spawn", process, parameters, item);
        let finished;
        return {
          instance: c.instance,
          process: c.process,
          // Asked for only when read, and never waited for by a result.
          get finished() {
            finished ??= parkable("childFinished.park", c.instance);
            return finished;
          },
        };
      },
      ask: (id, o) => parkable("ask.park", id, o),
      action: (n, o) => send("action", n, o),
      now: () => d.now + (Date.now() - started),
    };
    if (!d.noAbort) track(host.setAbort(() => aborted.abort()));

    let keepHost = false; // a handler's cleanup still calls the host
    let produce; // the next promise of the code: its result, or its generator's next
    let shape;
    let stop = async () => ({ vars: diff() });
    if (kind === "handler") {
      const fn = handlers[layer]?.[key];
      if (typeof fn !== "function") throw new Error("no handler " + layer + "/" + key);
      let once = Promise.resolve(fn(ctx));
      produce = () => once;
      shape = (r) => {
        if (typeof r !== "function") {
          aborted.signal.addEventListener("abort", release, { once: true });
          return { done: true };
        }
        keepHost = true;
        return {
          done: true,
          cleanup: async () => {
            try { await r(); await flush(); return diff(); } finally { release(); }
          },
        };
      };
    } else {
      const fn = triggers[key];
      if (typeof fn !== "function") throw new Error("no trigger " + key);
      const r = fn(ctx);
      if (isIterable(r)) {
        const it = Symbol.asyncIterator in r ? r[Symbol.asyncIterator]() : r[Symbol.iterator]();
        produce = () => Promise.resolve(it.next());
        shape = (n) => (n.done ? (release(), { done: true }) : { done: false, value: n.value });
        stop = async () => { await it.return?.(); await flush(); return { vars: diff() }; };
      } else {
        const once = Promise.resolve(r);
        produce = () => once;
        shape = (value) => {
          aborted.signal.addEventListener("abort", release, { once: true });
          return { done: true, value };
        };
      }
    }
    let current;
    const advance = async () => {
      current ??= produce();
      const r = await Promise.race([current, parkPromise]);
      if (r === PARK) return { parked: true, vars: diff() };
      current = undefined;
      await flush();
      const out = shape(r);
      return { ...out, vars: diff() };
    };
    const first = await advance();
    return { ...first, session: new Session(advance, (o) => settle(o), stop, () => { if (!keepHost) release(); }, () => aborted.abort()) };
  }
}
`;
