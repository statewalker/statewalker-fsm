// The process loader of workerd, CellD and CellB: process code cannot be imported there (no
// `import()` of code, no eval), so each bundle runs in its own isolate, loaded through the
// runtime's Worker Loader, and the engine calls it over Workers RPC.
//
// The loaded worker holds the bundle's module and a shim (SHIM below, plain JavaScript run in the
// loaded worker). A trigger is a declaration (statewalker-root#693): the shim describes each one
// (its watches, observation or subscription), and the engine evaluates it with one plain call,
// `evaluate(name, input)`, given a snapshot of the data it declares; the shim runs the engine's
// own evaluator (triggerRuntimeSource) over it. For each call of a handler the engine sends a
// description of the state context (state, visit, item, a copy of the variables, the time) and a
// host of function stubs; the shim rebuilds a local context from them:
//   - async calls (files, shared) go to the host and wait for its answer;
//   - `form`, `action`, `job` and `spawn` answer at once, locally, as the engine does: from the
//     data the description carries (the visit's forms and actions, the state's asks with their
//     deadlines, the instance's recorded jobs) and the engine's own rules, generated from their
//     source (contextRuntimeSource, statewalker-root#697); their writes go to the engine;
//   - fire-and-forget calls (show, log, form, action, job, spawn) are tracked, and a handler's
//     result waits for them first, so a result never overtakes them;
//   - the variables are local: every call to the host and every result carries what changed
//     since (a diff by top-level key), which the engine applies in place to its variables. Changes
//     the engine makes to the variables while a call runs are not seen by that call;
//   - a state's exit handler (`exits/`) and a process's cleanup kind (`cleanups/`) run the same
//     way, with the narrower exit context (statewalker-root#695); a handler returns nothing;
//   - the calls end with the call: the host's stub is the call's parameter, released when it
//     returns, so a context used after its handler returned throws.
import type {
  BundleSource,
  CleanupHandler,
  ExitContext,
  ExitHandler,
  LoadedProcess,
  ProcessLoader,
  ProcessModule,
  StateContext,
  StateHandler,
  TriggerInput,
  TriggerResult,
} from "../core/index.ts";
import {
  CONTEXT_DATA,
  type ContextData,
  contextRuntimeSource,
  invalidTrigger,
  type LoadedTrigger,
} from "../core/index.ts";
import {
  bundleFiles,
  isWatch,
  loadBundle,
  type Migrate,
  type MigrateContext,
  type MigrateInput,
  type MigrateResult,
  type ProcessBundle,
  triggerRuntimeSource,
} from "../definitions/index.ts";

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

/** A trigger export as the shim describes it: its watches and kind, or nothing (not a trigger). */
type TriggerDescription = { watch: string[]; kind: "observe" | "subscribe" } | null;

/** The shim's names for the module's exports. */
type Description = {
  triggers: Record<string, TriggerDescription>;
  handlers: Record<string, string[]>;
  /** The states with an exit handler. */
  exits?: string[];
  /** The process's cleanup kinds. */
  cleanups?: string[];
  /** The migration steps with a `migrate` (statewalker-root#663), by step id. */
  migrations?: string[];
};

/** What changed in the variables: keys set (to their new value) and keys deleted. */
type VariablesDiff = { set: Record<string, unknown>; del: string[] } | undefined;

type Entrypoint = {
  describe(): Promise<Description>;
  evaluate(name: string, input: TriggerInput): Promise<TriggerResult>;
  /**
   * Runs a handler (`layer`/`key`), an exit handler (`key`: its state) or a cleanup kind (`key`:
   * the kind, given `params`).
   */
  run(
    kind: "handler" | "exit" | "cleanup",
    layer: string,
    key: string,
    context: unknown,
    host: unknown,
    params?: Record<string, unknown>,
  ): Promise<{ vars?: VariablesDiff }>;
  /**
   * Runs a migration step's pure `migrate` (statewalker-root#663) over data; `host.readFile`
   * reads the instance's data, the only call it makes back.
   */
  migrate(
    id: string,
    input: MigrateInput,
    context: Omit<MigrateContext, "readFile">,
    host: { readFile(path: string): Promise<string | undefined> },
  ): Promise<MigrateResult>;
};

/** Applies a diff of the shim's variables to the engine's, in place. */
function applyDiff(variables: Record<string, unknown>, diff: VariablesDiff) {
  if (!diff) return;
  Object.assign(variables, diff.set);
  for (const key of diff.del) delete variables[key];
}

/** The host a call's shim reaches the engine's context through (an exit's has no spawn, job…). */
function hostOf(ctx: ExitContext & Partial<StateContext>) {
  const apply = (diff: VariablesDiff) => applyDiff(ctx.variables, diff);
  const calls: Record<string, (...args: never[]) => unknown> = {
    show: (key: string, content: Parameters<StateContext["show"]>[1]) => ctx.show?.(key, content),
    log: (message: string, data?: Record<string, unknown>) => ctx.log(message, data),
    "files.read": (path: string) => ctx.files.read(path),
    "files.write": (path: string, content: string) => ctx.files.write(path, content),
    "files.exists": (path: string) => ctx.files.exists(path),
    "files.remove": (path: string) => ctx.files.remove(path),
    "files.removeFolder": (path: string) => ctx.files.removeFolder(path),
    "shared.read": (path: string) => ctx.shared.read(path),
    "shared.write": (path: string, content: string, options?: { version?: string }) =>
      ctx.shared.write(path, content, options),
    spawn: (key: string, request: Parameters<StateContext["spawn"]>[1]) => {
      if (!ctx.spawn) throw new Error("an exit spawns nothing");
      return ctx.spawn(key, request);
    },
    job: (key: string, request: Parameters<StateContext["job"]>[1]) => {
      if (!ctx.job) throw new Error("an exit requests no job");
      return ctx.job(key, request);
    },
    form: (id: string, overrides?: Parameters<StateContext["form"]>[1]) => {
      if (!ctx.form) throw new Error("an exit opens no form");
      ctx.form(id, overrides);
    },
    action: (name: string, options?: Parameters<StateContext["action"]>[1]) => {
      if (!ctx.action) throw new Error("an exit offers no action");
      ctx.action(name, options);
    },
    onExit: (key: string, kind: string, params?: Record<string, unknown>) => {
      if (!ctx.onExit) throw new Error("an exit records no cleanup");
      ctx.onExit(key, kind, params);
    },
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
          return { value: await (fn as (...a: unknown[]) => unknown)(...args) };
        } catch (error) {
          return { error: errorData(error) };
        }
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

function describeContext(ctx: ExitContext) {
  const data = (ctx as { [CONTEXT_DATA]?: () => ContextData })[CONTEXT_DATA]?.();
  return {
    state: ctx.state,
    visit: ctx.visit,
    item: ctx.item,
    variables: ctx.variables,
    now: ctx.now(),
    ...(data ? { data } : {}),
  };
}

function moduleOf(entry: Entrypoint, description: Description): ProcessModule {
  const trigger = (name: string, d: TriggerDescription): LoadedTrigger =>
    d && Array.isArray(d.watch) && d.watch.every((w) => typeof w === "string" && isWatch(w))
      ? { watch: d.watch, kind: d.kind, evaluate: (input) => entry.evaluate(name, input) }
      : invalidTrigger(name);
  const call = async (
    kind: "handler" | "exit" | "cleanup",
    layer: string,
    key: string,
    ctx: ExitContext,
    params?: Record<string, unknown>,
  ) => {
    const { apply, host } = hostOf(ctx);
    const result = await entry.run(kind, layer, key, describeContext(ctx), host, params);
    apply(result.vars);
  };
  const handler =
    (layer: string, key: string): StateHandler =>
    (ctx) =>
      call("handler", layer, key, ctx);
  const exit =
    (key: string): ExitHandler =>
    (ctx) =>
      call("exit", "", key, ctx);
  const cleanup =
    (kind: string): CleanupHandler =>
    (params, ctx) =>
      call("cleanup", "", kind, ctx, params);
  return {
    triggers: Object.fromEntries(
      Object.entries(description.triggers).map(([k, d]) => [k, trigger(k, d)]),
    ),
    handlers: Object.fromEntries(
      Object.entries(description.handlers).map(([layer, keys]) => [
        layer,
        Object.fromEntries(keys.map((k) => [k, handler(layer, k)])),
      ]),
    ),
    exits: Object.fromEntries((description.exits ?? []).map((k) => [k, exit(k)])),
    cleanups: Object.fromEntries((description.cleanups ?? []).map((k) => [k, cleanup(k)])),
    // Scripted stand-ins are data for the agent adapter, run inside the loaded worker later.
    scripted: {},
    ...(description.migrations?.length
      ? {
          migrations: Object.fromEntries(
            description.migrations.map((id): [string, Migrate] => [
              id,
              (input, { readFile, ...context }) =>
                entry.migrate(id, input, context, { readFile: (path) => readFile(path) }),
            ]),
          ),
        }
      : {}),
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
    'import { WorkerEntrypoint } from "cloudflare:workers";',
    'import * as mod from "./process.js";',
    "",
  ].join("\n") +
  `
const triggers = mod.triggers ?? {};
const handlers = mod.handlers ?? {};
const exits = mod.exits ?? {};
const cleanups = mod.cleanups ?? {};
const migrations = mod.migrations ?? {};
const functionsOf = (o) => Object.keys(o).filter((k) => typeof o[k] === "function");
// The engine's evaluator of declared triggers, generated from its own source.
${triggerRuntimeSource()}
// The engine's answers of form, action, job and spawn, generated from its own source.
${contextRuntimeSource()}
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

export default class extends WorkerEntrypoint {
  describe() {
    const describeTrigger = (t) =>
      typeof t === "object" && t !== null && Array.isArray(t.watch)
        ? typeof t.observe === "function"
          ? { watch: t.watch, kind: "observe" }
          : typeof t.init === "function" && typeof t.on === "function"
            ? { watch: t.watch, kind: "subscribe" }
            : null
        : null;
    return {
      triggers: Object.fromEntries(Object.keys(triggers).map((k) => [k, describeTrigger(triggers[k])])),
      handlers: Object.fromEntries(
        Object.entries(handlers).map(([layer, h]) => [
          layer,
          functionsOf(h),
        ]),
      ),
      exits: functionsOf(exits),
      cleanups: functionsOf(cleanups),
      migrations: functionsOf(migrations),
    };
  }

  async migrate(id, input, c, host) {
    const fn = migrations[id];
    if (typeof fn !== "function") throw new Error("no migration step " + id);
    return (await fn(input, { ...c, readFile: (p) => host.readFile(p) })) ?? {};
  }

  evaluate(name, input) {
    const t = triggers[name];
    if (!t) throw new Error("no trigger " + name);
    return evaluateTrigger(t, input);
  }

  async run(kind, layer, key, d, host, params) {
    // The host's stub is this call's parameter: the calls end with the call.
    let ended = false;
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
    const call = (name, ...args) => {
      if (ended) return Promise.reject(new Error("the call ended: its context writes nothing more"));
      return host.call(diff(), name, ...args).then((r) => {
        if (!r.error) return r.value;
        const { name: errorName, message, ...props } = r.error;
        throw Object.assign(new Error(message), { name: errorName }, props);
      });
    };
    const send = (name, ...args) => track(call(name, ...args));
    const fire = (name, ...args) => {
      send(name, ...args);
    };
    const started = Date.now();
    const now = () => d.now + (Date.now() - started);
    const local = localAnswers(
      d.data || { forms: {}, actions: {}, asks: {}, deadlines: {}, jobs: {} },
      d.state.key,
    );
    const ctx = {
      state: d.state,
      visit: d.visit,
      item: d.item,
      variables: vars,
      files: {
        read: (p) => send("files.read", p),
        write: (p, c) => send("files.write", p, c),
        exists: (p) => send("files.exists", p),
        remove: (p) => send("files.remove", p),
        removeFolder: (p) => send("files.removeFolder", p),
      },
      shared: {
        read: (p) => send("shared.read", p),
        write: (p, c, o) => send("shared.write", p, c, o),
      },
      show: (k, c) => fire("show", k, c),
      log: (m, data) => fire("log", m, data),
      // The write goes to the engine; the answer is here, as the engine's (statewalker-root#697).
      spawn(key, request) {
        send("spawn", key, request);
        return local.spawn(key, request);
      },
      job(key, request) {
        send("job", key, request);
        return local.job(key, request);
      },
      form(id, o) {
        fire("form", id, o);
        return local.form(id, o, now());
      },
      action(n, o) {
        fire("action", n, o);
        return local.action(n, o);
      },
      onExit: (k, c, p) => fire("onExit", k, c, p),
      now,
    };
    // An exit's context: no spawn, ask, action or onExit. Its time is the engine's at the call
    // (an exit runs once and short; the engine's clock is what a reload sees too).
    const exitCtx = {
      state: ctx.state,
      visit: ctx.visit,
      item: ctx.item,
      variables: vars,
      files: ctx.files,
      shared: ctx.shared,
      log: ctx.log,
      now: () => d.now,
    };
    try {
      if (kind === "exit") {
        const fn = exits[key];
        if (typeof fn !== "function") throw new Error("no exit handler " + key);
        await fn(exitCtx);
      } else if (kind === "cleanup") {
        const fn = cleanups[key];
        if (typeof fn !== "function") throw new Error("no cleanup kind " + key);
        await fn(params ?? {}, exitCtx);
      } else {
        const fn = handlers[layer]?.[key];
        if (typeof fn !== "function") throw new Error("no handler " + layer + "/" + key);
        const r = await fn(ctx);
        if (typeof r === "function") {
          throw new Error(
            "it returned a function: a handler returns nothing, and records what its state's exit undoes with ctx.onExit",
          );
        }
      }
      await flush();
      return { vars: diff() };
    } finally {
      await flush();
      ended = true;
    }
  }
}
`;
