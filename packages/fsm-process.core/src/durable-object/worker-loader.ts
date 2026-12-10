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
  /** #107 prototype: long waits (ask, a child's end, an action run) that may be suspended. */
  suspensions?: Suspensions;
};

/**
 * #107 prototype. The long waits of loaded code (ask, childFinished, action) and the calls in
 * flight into loaded workers. `suspendAll` answers every long wait with `{ suspended }`: the shim
 * drops the call, the engine side waits for the wait's promise in memory, then runs the
 * trigger/handler again (its ask then returns the answered request).
 */
export class Suspensions {
  private waits = new Set<() => void>();
  inFlight = 0;
  suspended = 0;
  reruns = 0;
  get waiting() {
    return this.waits.size;
  }
  wait<T>(p: Promise<T>): Promise<{ value: T } | { suspended: true }> {
    return new Promise((resolve, reject) => {
      let done = false;
      const settle = (f: () => void) => {
        if (done) return;
        done = true;
        this.waits.delete(suspend);
        f();
      };
      const suspend = () => settle(() => resolve({ suspended: true }));
      this.waits.add(suspend);
      p.then(
        (value) => settle(() => resolve({ value })),
        (error) => settle(() => reject(error)),
      );
    });
  }
  suspendAll() {
    const all = [...this.waits];
    this.suspended += all.length;
    for (const s of all) s();
    return all.length;
  }
  async counted<T>(p: Promise<T>): Promise<T> {
    this.inFlight++;
    try {
      return await p;
    } finally {
      this.inFlight--;
    }
  }
}

/** The shim's names for the module's exports. */
type Description = { triggers: string[]; handlers: Record<string, string[]> };

/** What changed in the variables: keys set (to their new value) and keys deleted. */
type VariablesDiff = { set: Record<string, unknown>; del: string[] } | undefined;

/** An RPC stub of a function: callable, and disposed by whoever received it. */
type FunctionStub<F extends (...args: never[]) => unknown> = F & { [Symbol.dispose]?(): void };

type RemoteIterator = {
  next(): Promise<{ done: boolean; value?: unknown; vars?: VariablesDiff; suspended?: boolean }>;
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
    suspended?: boolean;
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
function hostOf(ctx: StateContext, suspensions?: Suspensions) {
  const children = new Map<string, Child>();
  /** What a suspended call waits for: the run goes on when it settles. */
  let wake: Promise<unknown> | undefined;
  let heldAbort: { dispose(): void } | undefined;
  const long = new Set(["ask", "childFinished", "action"]);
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
      const child = await ctx.spawn(process, parameters, item);
      children.set(child.instance, child);
      return { instance: child.instance, process: child.process };
    },
    childFinished: (instance: string) => {
      const child = children.get(instance);
      if (!child) throw new Error(`no child ${instance} spawned by this call`);
      return child.finished;
    },
    ask: (id: string, overrides?: Parameters<StateContext["ask"]>[1]) => ctx.ask(id, overrides),
    action: (name: string, options?: Parameters<StateContext["action"]>[1]) =>
      ctx.action(name, options),
  };
  return {
    apply,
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
          const p = Promise.resolve((fn as (...a: unknown[]) => unknown)(...args));
          if (suspensions && long.has(name)) {
            const r = await suspensions.wait(p);
            if ("suspended" in r) {
              wake = p.catch(() => {});
              return { suspended: true };
            }
            return { value: r.value };
          }
          return { value: await p };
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
        heldAbort = {
          dispose() {
            ctx.signal.removeEventListener("abort", fire);
            dispose(held);
          },
        };
        if (ctx.signal.aborted) fire();
        else ctx.signal.addEventListener("abort", fire, { once: true });
      },
    },
    dropAbort() {
      heldAbort?.dispose();
    },
    /** After a suspension: drops the abort stub, and resolves true once the run may go on (false: the visit ended). */
    resumeWhen(): Promise<boolean> {
      heldAbort?.dispose();
      const w = wake ?? Promise.resolve();
      if (ctx.signal.aborted) return Promise.resolve(false);
      return new Promise((resolve) => {
        const stop = () => resolve(false);
        ctx.signal.addEventListener("abort", stop, { once: true });
        w.then(() => {
          ctx.signal.removeEventListener("abort", stop);
          resolve(!ctx.signal.aborted);
        });
      });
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
  };
}

function moduleOf(
  entry: Entrypoint,
  description: Description,
  s?: Suspensions,
): ProcessModule {
  const counted = <T>(p: Promise<T>) => (s ? s.counted(p) : p);
  const trigger =
    (key: string): Trigger =>
    (ctx) => {
      // Always an async iterable to the engine: it pulls the remote generator, and stops it.
      return {
        async *[Symbol.asyncIterator]() {
          for (let attempt = 0; ; attempt++) {
            if (attempt && s) s.reruns++;
            const { apply, host, resumeWhen, dropAbort } = hostOf(ctx, s);
            const result = await counted(
              entry.run("trigger", null, key, describeContext(ctx), host),
            );
            apply(result.vars);
            if (result.suspended) {
              if (await resumeWhen()) continue;
              return;
            }
            const iter = result.iter;
            if (!iter) {
              dropAbort();
              if (result.value) yield result.value as string;
              return;
            }
            let suspended = false;
            try {
              for (;;) {
                const next = await counted(iter.next());
                apply(next.vars);
                if (next.suspended) {
                  suspended = true;
                  break;
                }
                if (next.done) return;
                yield next.value as string;
              }
            } finally {
              if (!suspended) {
                try {
                  apply((await iter.return()).vars);
                } catch {
                  // The loaded worker is gone: nothing to stop.
                }
              }
              dispose(iter);
            }
            // Suspended inside the generator: it runs again from its start once woken.
            if (!(await resumeWhen())) return;
          }
        },
      };
    };
  const handler =
    (layer: string, key: string): StateHandler =>
    async (ctx) => {
      let result: Awaited<ReturnType<Entrypoint["run"]>>;
      let apply: (diff: VariablesDiff) => void;
      let h: ReturnType<typeof hostOf>;
      for (let attempt = 0; ; attempt++) {
        if (attempt && s) s.reruns++;
        h = hostOf(ctx, s);
        apply = h.apply;
        result = await counted(entry.run("handler", layer, key, describeContext(ctx), h.host));
        apply(result.vars);
        if (!result.suspended) break;
        if (!(await h.resumeWhen())) return;
      }
      const cleanup = result.cleanup;
      if (!cleanup) h.dropAbort();
      if (!cleanup) return;
      return async () => {
        try {
          apply(await cleanup());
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
    return { bundle, module: moduleOf(entry, description, options.suspensions) };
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

class RemoteIterator extends RpcTarget {
  constructor(it, flush, diff, done, orSuspended) {
    super();
    this.it = it;
    this.flush = flush;
    this.diff = diff;
    this.done = done;
    this.orSuspended = orSuspended;
  }
  async next() {
    const o = await this.orSuspended(async () => {
      const r = await this.it.next();
      await this.flush();
      return r;
    });
    if (o.suspended) return { done: false, suspended: true, vars: this.diff() };
    const r = o.value;
    return { done: !!r.done, value: r.value, vars: this.diff() };
  }
  async return() {
    try {
      await this.it.return?.();
      await this.flush();
      return { vars: this.diff() };
    } finally {
      this.done();
    }
  }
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
    // #107: the engine answered a long wait with { suspended }: this call ends now, its code is dropped.
    let onSuspend;
    const suspendedP = new Promise((r) => (onSuspend = r));
    let isSuspended = false;
    const dropStubs = () => {
      try { host.call[Symbol.dispose](); } catch {}
      try { host.setAbort[Symbol.dispose](); } catch {}
    };
    const vars = d.variables;
    const diff = differ(vars);
    const pending = new Set();
    const track = (p) => {
      pending.add(p);
      p.catch(() => {}).finally(() => pending.delete(p));
      return p;
    };
    const flush = async () => {
      while (pending.size && !isSuspended)
        await Promise.race([Promise.allSettled([...pending]), suspendedP]);
    };
    // Runs fn, or ends with { suspended } when a long wait is suspended first.
    const orSuspended = async (fn) => {
      const r = await Promise.race([fn().then((value) => ({ value })), suspendedP]);
      if (r.suspended) {
        released = true;
        dropStubs();
      }
      return r;
    };
    const call = (name, ...args) =>
      host.call(diff(), name, ...args).then((r) => {
        if (r.suspended) {
          isSuspended = true;
          onSuspend({ suspended: true });
          return new Promise(() => {});
        }
        if (!r.error) return r.value;
        const { name: errorName, message, ...props } = r.error;
        throw Object.assign(new Error(message), { name: errorName }, props);
      });
    const send = (name, ...args) => track(call(name, ...args));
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
    var released = false;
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
            finished ??= linger(call("childFinished", c.instance));
            return finished;
          },
        };
      },
      ask: (id, o) => send("ask", id, o),
      action: (n, o) => send("action", n, o),
      now: () => d.now + (Date.now() - started),
    };
    track(host.setAbort(() => aborted.abort()));

    if (kind === "handler") {
      const fn = handlers[layer]?.[key];
      if (typeof fn !== "function") throw new Error("no handler " + layer + "/" + key);
      const o = await orSuspended(async () => {
        const r = await fn(ctx);
        await flush();
        return r;
      });
      if (o.suspended) return { vars: diff(), suspended: true };
      const r = o.value;
      if (typeof r !== "function") {
        release(); // #107: nothing lingers once a handler returned
        return { vars: diff() };
      }
      return {
        vars: diff(),
        cleanup: async () => {
          try {
            await r();
            await flush();
            return diff();
          } finally {
            release();
          }
        },
      };
    }

    const fn = triggers[key];
    if (typeof fn !== "function") throw new Error("no trigger " + key);
    const r = fn(ctx);
    if (isIterable(r)) {
      const it = Symbol.asyncIterator in r ? r[Symbol.asyncIterator]() : r[Symbol.iterator]();
      await flush();
      if (isSuspended) {
        dropStubs();
        return { vars: diff(), suspended: true };
      }
      return {
        vars: diff(),
        iter: new RemoteIterator(it, flush, diff, release, orSuspended),
      };
    }
    const o = await orSuspended(async () => {
      const value = await r;
      await flush();
      return value;
    });
    if (o.suspended) return { vars: diff(), suspended: true };
    const value = o.value;
    release(); // #107: nothing lingers once a trigger returned
    return { vars: diff(), value };
  }
}
`;
