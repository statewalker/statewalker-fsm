// Process code in another isolate (a Worker Loader's worker on workerd, a worker thread on Node, a
// Web Worker in the browser): the shim that runs there over the bundle's module, and the engine's
// side of its calls. The engine calls the shim's entrypoint (describe, evaluate, run, migrate).
//
// The worker holds the bundle's module and a shim (SHIM below, plain JavaScript run in the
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
//   - `ctx.step` (a handler's) runs the engine's step runtime in the worker, generated from its
//     source (stepHostSource), over the host's step calls ("step", step-host.ts): the visit's
//     records and events, the engine's clock and waits, the visit's abort (statewalker-fsm#474);
//   - a state's exit handler (`exits/`) and a process's cleanup kind (`cleanups/`) run the same
//     way, with the narrower exit context (statewalker-root#695); a handler returns nothing;
//   - the calls end with the call: the host's stub is the call's parameter, released when it
//     returns, so a context used after its handler returned throws.

import {
  isWatch,
  type Migrate,
  type MigrateContext,
  type MigrateInput,
  type MigrateResult,
  type TriggerInput,
  type TriggerResult,
  triggerRuntimeSource,
} from "../definitions/index.ts";
import { CALL_RESTS, type CallRests } from "./call-rests.ts";
import type {
  CleanupHandler,
  ExitContext,
  ExitHandler,
  StateContext,
  StateHandler,
} from "./context.ts";
import { CONTEXT_DATA, type ContextData, contextRuntimeSource } from "./context-runtime.ts";
import type { ProcessModule, RunFiles } from "./ports.ts";
import { guardInputsSource } from "./stand-in-inputs.ts";
import {
  STEP_HOST,
  type StepHost,
  type StepOp,
  stepHostCalls,
  stepHostSource,
} from "./step-host.ts";
import { invalidTrigger, type LoadedTrigger } from "./triggers.ts";

/** A trigger export as the shim describes it: its watches and kind, or nothing (not a trigger). */
export type TriggerDescription = { watch: string[]; kind: "observe" | "subscribe" } | null;

/** The shim's names for the module's exports. */
export type Description = {
  triggers: Record<string, TriggerDescription>;
  handlers: Record<string, string[]>;
  /** The states with an exit handler. */
  exits?: string[];
  /** The process's cleanup kinds. */
  cleanups?: string[];
  /** The migration steps with a `migrate` (statewalker-root#663), by step id. */
  migrations?: string[];
  /** The states with a scripted stand-in (`scripted/`). */
  scripted?: string[];
};

/** What changed in the variables: keys set (to their new value) and keys deleted. */
export type VariablesDiff = { set: Record<string, unknown>; del: string[] } | undefined;

export type Entrypoint = {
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
  /**
   * Plays the scripted stand-in of `state` in the worker over `call` (an agent call without its
   * tools' functions and its files), reaching the tools and files through `host.call`, and each
   * event it yields as `host.call("event", event)`, which answers once the engine took it: the
   * events and the tool calls stay in order, as in the engine's own isolate. Every answer says
   * whether the engine's call was aborted, which aborts the stand-in's signal.
   */
  standIn(state: string, call: unknown, host: unknown): Promise<unknown>;
};

/** What a scripted stand-in is given, as the agent adapter has it (agents' AgentCall). */
type StandInCall = {
  tools: Array<{
    name: string;
    description?: string;
    inputSchema?: unknown;
    run(input: Record<string, unknown>, options: { signal: AbortSignal }): Promise<unknown>;
  }>;
  files: RunFiles;
  [field: string]: unknown;
};

/** A stand-in's call as it crosses to the worker: its tools by name and schema, no files. */
function standInData({ tools, files: _files, inputs, ...rest }: StandInCall) {
  return {
    ...rest,
    // A plain copy: the worker guards the inputs itself (stand-in-inputs.ts).
    inputs: { ...(inputs as Record<string, unknown> | undefined) },
    tools: tools.map(({ name, description, inputSchema }) => ({ name, description, inputSchema })),
  };
}

/**
 * What a stand-in in the worker reaches back for: the call's tools and files in the engine, and
 * `event`, each event it yields, answered once the engine took it (`take`).
 */
function standInHost(
  call: StandInCall,
  signal: AbortSignal,
  take: (event: unknown) => Promise<void>,
) {
  const ops: Record<string, (...args: never[]) => Promise<unknown>> = {
    event: (event: unknown) => take(event),
    tool: async (name: string, input: Record<string, unknown>) => {
      const tool = call.tools.find((t) => t.name === name);
      if (!tool) throw new Error(`no tool ${name}`);
      return tool.run(input, { signal });
    },
    "files.read": async (path: string, options?: { start?: number; length?: number }) => {
      const chunks: Uint8Array[] = [];
      for await (const chunk of call.files.read(path, options)) chunks.push(chunk);
      const bytes = new Uint8Array(chunks.reduce((n, c) => n + c.length, 0));
      let at = 0;
      for (const chunk of chunks) {
        bytes.set(chunk, at);
        at += chunk.length;
      }
      return bytes;
    },
    "files.write": (path: string, chunks: Uint8Array[]) => call.files.write(path, chunks),
    "files.list": async (path: string, options?: { recursive?: boolean }) => {
      const entries: unknown[] = [];
      for await (const entry of call.files.list(path, options)) entries.push(entry);
      return entries;
    },
    "files.exists": (path: string) => call.files.exists(path),
    "files.remove": (path: string) => call.files.remove(path),
  };
  return {
    async call(name: string, ...args: unknown[]) {
      const op = ops[name];
      try {
        if (!op) throw new Error(`no call ${name}`);
        const value = await op(...(args as never[]));
        return { value, aborted: signal.aborted };
      } catch (error) {
        return { error: errorData(error), aborted: signal.aborted };
      }
    },
  };
}

/** Applies a diff of the shim's variables to the engine's, in place. */
export function applyDiff(variables: Record<string, unknown>, diff: VariablesDiff) {
  if (!diff) return;
  Object.assign(variables, diff.set);
  for (const key of diff.del) delete variables[key];
}

/** The host a call's shim reaches the engine's context through (an exit's has no spawn, job…). */
export function hostOf(ctx: ExitContext & Partial<StateContext>) {
  /** Once its call was suspended or ended: what its code still sends is refused. */
  let revoked = false;
  /** Its loader ended the call in a rest (call-rests.ts): the only mark that runs it again. */
  let suspendedByLoader = false;
  const apply = (diff: VariablesDiff) => {
    if (!revoked) applyDiff(ctx.variables, diff);
  };
  const stepHost = (ctx as { [STEP_HOST]?: StepHost })[STEP_HOST];
  const steps = stepHost ? stepHostCalls(stepHost) : undefined;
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
    step: (...op: StepOp) => {
      if (!steps) throw new Error("an exit takes no steps");
      return steps.call(...op);
    },
  };
  return {
    apply,
    /** Ends what the call left of its steps (its waits, its calls in flight); refuses the rest. */
    close: () => {
      revoked = true;
      steps?.close();
    },
    /** Whether its loader ended the call in a rest (whatever error the call ended with). */
    wasSuspended: () => suspendedByLoader,
    /**
     * Its call was suspended (call-rests.ts): what its code still sends is refused, and this
     * resolves once a wait it rested in wakes (its timer, its event), or rejects with the visit's
     * abort. Its waits stay armed until then: `close` ends them after.
     */
    suspended: () => {
      revoked = true;
      return new Promise<void>((resolve, reject) => {
        if (!stepHost) return reject(new Error("a call without steps does not rest"));
        let off = () => {};
        const done = () => {
          off();
          stepHost.signal.aborted ? reject(stepHost.signal.reason) : resolve();
        };
        off = stepHost.onRest((resting) => {
          if (!resting) done();
        });
        if (!stepHost.resting() || stepHost.signal.aborted) done();
      });
    },
    host: {
      ...(stepHost
        ? {
            [CALL_RESTS]: {
              resting: stepHost.resting,
              onRest: stepHost.onRest,
              suspend: () => {
                revoked = true;
                suspendedByLoader = true;
              },
            } satisfies CallRests,
          }
        : {}),
      /**
       * Every call carries the variables' diff since the shim's last call. It answers
       * `{ value }`, or `{ error }` with the error's own properties (an error's `code`, like a
       * shared write's `stale`, does not cross RPC by itself): the shim throws it again.
       */
      async call(diff: VariablesDiff, name: string, ...args: unknown[]) {
        if (revoked)
          return { error: errorData(new Error("the call ended: it reaches the engine no more")) };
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
export function errorData(error: unknown): Record<string, unknown> {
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

/** An error again from its data ({@link errorData}): the same name, message and properties. */
export function errorOf(data: Record<string, unknown>): Error {
  const { name, message, ...props } = data;
  return Object.assign(new Error(String(message)), { name: String(name) }, props);
}

export function describeContext(ctx: ExitContext) {
  const data = (ctx as { [CONTEXT_DATA]?: () => ContextData })[CONTEXT_DATA]?.();
  // A handler's reasons (an exit's context has none).
  const { previousReason, enteredReason } = ctx as Partial<StateContext>;
  return {
    state: ctx.state,
    visit: ctx.visit,
    ...(previousReason ? { previousReason } : {}),
    ...(enteredReason ? { enteredReason } : {}),
    item: ctx.item,
    variables: ctx.variables,
    now: ctx.now(),
    ...(data ? { data } : {}),
  };
}

export function moduleOf(entry: Entrypoint, description: Description): ProcessModule {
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
    // A call its loader suspended (it rested past its wall budget, call-rests.ts) runs again,
    // whole, once a wait it rested in wakes: its steps replay from the journal. Only the loader's
    // mark counts: an error's name comes from the code.
    for (;;) {
      const { apply, host, close, suspended, wasSuspended } = hostOf(ctx);
      try {
        const result = await entry.run(kind, layer, key, describeContext(ctx), host, params);
        apply(result.vars);
        return;
      } catch (error) {
        if (!wasSuspended()) throw error;
        await suspended();
      } finally {
        close();
      }
    }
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
    // Scripted stand-ins run inside the loaded worker; their events come back when they end.
    scripted: Object.fromEntries(
      (description.scripted ?? []).map((state) => [
        state,
        (call: StandInCall, options: { signal?: AbortSignal } = {}) =>
          (async function* () {
            const signal = options.signal ?? new AbortController().signal;
            // Each event the worker sends waits here until it is taken: the stand-in goes on
            // (its next tool call) only once the adapter has had the event before it.
            const queue: Array<{ event: unknown; taken(): void }> = [];
            let wake: (() => void) | undefined;
            let ended = false;
            let failure: { error: unknown } | undefined;
            const take = (event: unknown) =>
              new Promise<void>((taken) => {
                queue.push({ event, taken });
                wake?.();
              });
            const stop = () => {
              ended = true;
              wake?.();
            };
            entry
              .standIn(state, standInData(call), standInHost(call, signal, take))
              .then(stop, (error: unknown) => {
                failure = { error };
                stop();
              });
            for (;;) {
              const next = queue.shift();
              if (next) {
                yield next.event;
                next.taken();
                continue;
              }
              if (ended) {
                if (failure) throw failure.error;
                return;
              }
              await new Promise<void>((resolve) => {
                wake = resolve;
              });
              wake = undefined;
            }
          })(),
      ]),
    ),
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
 * The shim's module: `prelude` (its imports: the bundle's module as `mod`, and the
 * `WorkerEntrypoint` class its entrypoint extends), then the shim, whose default export is the
 * entrypoint.
 */
export function shimSource(prelude: string): string {
  return `${prelude}\n${shimBody()}`;
}

/**
 * The shim after its imports (plain JavaScript, run in the worker). Made on use: a build of the
 * engine below the shipped source's floor is refused there, not when the module loads (#423); the
 * `/durable-object` entry's `SHIM` is made as that entry loads, so it refuses at import.
 */
const shimBody = () => `
const triggers = mod.triggers ?? {};
const handlers = mod.handlers ?? {};
const exits = mod.exits ?? {};
const cleanups = mod.cleanups ?? {};
const migrations = mod.migrations ?? {};
const scripted = mod.scripted ?? {};
const functionsOf = (o) => Object.keys(o).filter((k) => typeof o[k] === "function");
// The functions below come from the engine's source: written without the constructs a build that
// keeps names wraps in its helper (a minified one renames it), so they need none (#329, #368).
// The engine's evaluator of declared triggers, generated from its own source.
${triggerRuntimeSource()}
// The engine's answers of form, action, job and spawn, generated from its own source.
${contextRuntimeSource()}
// A handler's step API (ctx.step) over the engine's step calls, generated from its own source.
${stepHostSource()}
// A stand-in's guarded inputs (#312), generated from the engine's own source.
${guardInputsSource()}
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
      scripted: functionsOf(scripted),
    };
  }

  async standIn(state, d, host) {
    const fn = scripted[state];
    if (typeof fn !== "function") throw new Error("no scripted stand-in " + state);
    // The engine's abort reaches the stand-in with the answer of its next call back.
    const aborting = new AbortController();
    const call = (name, ...args) =>
      host.call(name, ...args).then((r) => {
        if (r.aborted && !aborting.signal.aborted) aborting.abort();
        if (!r.error) return r.value;
        const { name: errorName, message, ...props } = r.error;
        throw Object.assign(new Error(message), { name: errorName }, props);
      });
    const guard = guardInputs(d.inputs ?? {}, state);
    const emit = async (event) => {
      for (const text of guard.takeWarnings()) await call("event", { type: "text", text });
      await call("event", event);
    };
    const given = {
      ...d,
      inputs: guard.inputs,
      tools: d.tools.map((t) => ({ ...t, run: (input) => call("tool", t.name, input) })),
      files: {
        read: (p, o) => (async function* () { yield await call("files.read", p, o); })(),
        write: async (p, content) => {
          const chunks = [];
          for await (const c of content) chunks.push(c);
          await call("files.write", p, chunks);
        },
        list: (p, o) => (async function* () { for (const e of await call("files.list", p, o)) yield e; })(),
        exists: (p) => call("files.exists", p),
        remove: (p) => call("files.remove", p),
      },
    };
    try {
      const out = fn(given, { signal: aborting.signal });
      const iterable =
        out && (typeof out[Symbol.asyncIterator] === "function" || typeof out[Symbol.iterator] === "function");
      if (iterable) {
        for await (const event of out) await emit(event);
      } else {
        await emit({ type: "result", ...(await out) });
      }
    } catch (error) {
      // A stand-in that fails on the undefined it read still says which name it was.
      for (const text of guard.takeWarnings()) {
        await call("event", { type: "text", text }).catch(() => {});
      }
      throw error;
    }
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
      ...(d.previousReason ? { previousReason: d.previousReason } : {}),
      ...(d.enteredReason ? { enteredReason: d.enteredReason } : {}),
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
      // The step runtime runs here; its journal, clock and waits are the engine's (#474).
      step: remoteStep((...op) => call("step", ...op), d.now),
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
