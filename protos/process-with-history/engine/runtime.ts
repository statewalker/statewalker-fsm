// The engine: runs any process definition on @statewalker/fsm.
//
// On entering a state it builds a ProcessContext, checks the state's required inputs, snapshots
// its declared outputs, runs every layer's handler for the state (engine layers, the process's
// handler layers, the agent layer), diffs the outputs into ctx.changes, then iterates the state's
// trigger — an async generator — and dispatches each event it yields. On exit it runs the
// functions the handlers returned, in reverse order, and stops the trigger.
//
// After each leaf it emits "step:end"; dump() gives the run's state at that point (a layer commits
// it). A runtime given a dump resumes from it: the chart is entered along the dump's stack (an
// extra initial transition on the resume event in each composite of the path), and the leaf
// re-yields the event it yielded then, without running anything — the chart decides what follows.

import { KEY_STATES, KEY_TERMINATE, startProcess } from "@statewalker/fsm";
import type { DefinitionRef, ProcessDump, ResumePoint } from "../contract/context.ts";
import { definitionRef } from "./definition.ts";
import { triggerName } from "./loader.ts";
import { diff, missingInputs, snapshot } from "./observe.ts";
import type {
  InputProvider,
  InputRequest,
  InputResponse,
  Layer,
  ProcessContext,
  ProcessDefinition,
  ProcessEventName,
  ProcessEvents,
  ProcessStateConfig,
  RuntimeApi,
  StateInfo,
  StateNode,
  Trigger,
  TriggerEvent,
} from "./types.ts";
import { Workspace } from "./workspace.ts";

export type RuntimeOptions = {
  process: ProcessDefinition;
  workspace: Workspace | string;
  /** Layers around the process's own: observers, input providers, the agent layer, scripted stand-ins. */
  layers?: Layer[];
  /** Layers whose handlers run before the process's handler layers (observers). */
  beforeLayers?: Layer[];
  vars?: Record<string, unknown>;
  /** The event a handler error or a missing input turns into (default "failed"). */
  failureEvent?: string;
  /** The state whose completion means the run failed (default "Failed"). */
  failureState?: string;
  /** Resume from a dump (variables in `vars` override the dump's). */
  resume?: ProcessDump;
  /** The definition reference dumps record (computed from the process folder when absent). */
  definition?: DefinitionRef;
};

/** The start event of a resumed run; composites on the resume path take it to the next state of the path. */
export const RESUME_EVENT = "$resume";

/** A copy of the chart where each composite on `stack` enters its next state of the stack on RESUME_EVENT. */
export function withResumePath(config: ProcessStateConfig, stack: string[]): ProcessStateConfig {
  const copy = structuredClone(config);
  let node: ProcessStateConfig | undefined = copy;
  if (copy.key !== stack[0])
    throw new Error(`Resume stack starts at ${stack[0]}, the chart at ${copy.key}`);
  for (let i = 1; i < stack.length; i++) {
    const parent: ProcessStateConfig = node as ProcessStateConfig;
    node = parent.states?.find((s) => s.key === stack[i]);
    if (!node)
      throw new Error(`Resume stack: ${stack.slice(0, i + 1).join("/")} is not in the chart`);
    parent.transitions = [["", RESUME_EVENT, stack[i]], ...(parent.transitions ?? [])];
  }
  return copy;
}

export type RunResult = {
  status: "completed" | "failed";
  lastState?: string;
  vars: Record<string, unknown>;
};

type Listener = (payload: never) => void | Promise<void>;
type Exit = () => void | Promise<void>;

export function indexStates(config: ProcessStateConfig): StateNode[] {
  const nodes: StateNode[] = [];
  const walk = (c: ProcessStateConfig, parent?: StateNode) => {
    const node: StateNode = {
      key: c.key,
      path: parent ? [...parent.path, c.key] : [c.key],
      config: c,
      parent,
      isLeaf: !c.states?.length,
    };
    nodes.push(node);
    for (const child of c.states ?? []) walk(child, node);
  };
  walk(config);
  return nodes;
}

export class ProcessRuntime implements RuntimeApi {
  readonly process: ProcessDefinition;
  readonly workspace: Workspace;
  readonly states: StateNode[];
  private readonly byKey = new Map<string, StateNode>();
  private readonly listeners = new Map<string, Listener[]>();
  private readonly providers: InputProvider[] = [];
  private readonly triggers: Record<string, Trigger>;
  private readonly layers: Layer[];
  private readonly failureEvent: string;
  private readonly failureState: string;
  private readonly initialVars: Record<string, unknown>;
  private vars: Record<string, unknown> = {};
  private seq = 0;
  private lastLeaf?: string;
  private readonly attempts = new Map<string, number>();
  private readonly visits = new Map<string, number>();
  private readonly reasons = new Map<string, string>();
  private stoppedByGuard = false;
  private readonly resume?: ProcessDump;
  private pendingResume?: ResumePoint;
  private readonly entered = new Map<string, string>();
  private lastAt?: ResumePoint;
  private status: ProcessDump["status"] = "running";
  private definitionRefValue?: DefinitionRef;

  constructor(options: RuntimeOptions) {
    this.process = options.process;
    this.workspace =
      typeof options.workspace === "string" ? new Workspace(options.workspace) : options.workspace;
    this.states = indexStates(this.process.config);
    for (const node of this.states) {
      if (this.byKey.has(node.key)) throw new Error(`State key used twice: ${node.key}`);
      this.byKey.set(node.key, node);
    }
    this.triggers = { ...this.process.triggers };
    this.layers = [
      ...(options.beforeLayers ?? []),
      ...this.process.layers,
      ...(options.layers ?? []),
    ];
    this.initialVars = options.vars ?? {};
    this.failureEvent = options.failureEvent ?? "failed";
    this.failureState = options.failureState ?? "Failed";
    this.resume = options.resume;
    this.definitionRefValue = options.definition;
  }

  get definition(): DefinitionRef {
    this.definitionRefValue ??= definitionRef(this.process);
    return this.definitionRefValue;
  }

  /** The run's state now: what a commit records as .process/state.json. */
  dump(): ProcessDump {
    return {
      format: 1,
      definition: this.definition,
      status: this.status,
      step: this.seq,
      ...(this.lastAt ? { at: this.lastAt } : {}),
      entered: Object.fromEntries(this.entered),
      counters: {
        attempts: Object.fromEntries(this.attempts),
        visits: Object.fromEntries(this.visits),
        ...(this.lastLeaf ? { lastLeaf: this.lastLeaf } : {}),
        reasons: Object.fromEntries(this.reasons),
      },
      vars: structuredClone(this.vars),
    };
  }

  getState(key: string): StateNode | undefined {
    return this.byKey.get(key);
  }
  registerInputProvider(provider: InputProvider): void {
    this.providers.unshift(provider);
  }
  registerTrigger(name: string, trigger: Trigger): void {
    this.triggers[name] = trigger;
  }

  on<E extends ProcessEventName>(
    name: E,
    fn: (payload: ProcessEvents[E]) => void | Promise<void>,
  ): () => void {
    const list = this.listeners.get(name) ?? [];
    list.push(fn as Listener);
    this.listeners.set(name, list);
    return () => list.splice(list.indexOf(fn as Listener), 1);
  }

  async emit<E extends ProcessEventName>(name: E, payload: ProcessEvents[E]): Promise<void> {
    for (const fn of this.listeners.get(name) ?? []) {
      try {
        await (fn as (p: ProcessEvents[E]) => void | Promise<void>)(payload);
      } catch (error) {
        console.error(`[engine] listener of ${name} failed:`, error);
      }
    }
  }

  private async ask(state: string, request: InputRequest): Promise<InputResponse | undefined> {
    const full = { ...request, state, workspaceRoot: this.workspace.root };
    const provider = this.providers.find((p) => p.accepts(full));
    if (!provider) throw new Error(`No input provider answers "${request.kind}" (state ${state})`);
    await this.emit("input:request", { state, request, provider: provider.name });
    const response = await provider.provide(full);
    await this.emit("input:response", { state, request, response, provider: provider.name });
    return response;
  }

  async run(): Promise<RunResult> {
    for (const layer of this.layers) await layer.setup?.(this);
    const r = this.resume;
    this.vars = { ...(r ? structuredClone(r.vars) : {}), ...this.initialVars };
    if (r) {
      this.seq = r.step;
      for (const [k, v] of Object.entries(r.counters.attempts)) this.attempts.set(k, v);
      for (const [k, v] of Object.entries(r.counters.visits)) this.visits.set(k, v);
      for (const [k, v] of Object.entries(r.counters.reasons)) this.reasons.set(k, v);
      this.lastLeaf = r.counters.lastLeaf;
      this.lastAt = r.at;
      this.pendingResume = r.at;
    }
    this.workspace.writeVars(this.vars);
    await this.emit("process:start", {
      process: this.process.name,
      workspace: this.workspace.root,
      vars: this.vars,
      ...(r ? { resumed: { step: r.step, at: r.at } } : {}),
    });

    let finish!: (r: RunResult) => void;
    const finished = new Promise<RunResult>((r) => {
      finish = r;
    });
    const fsmContext: Record<string, unknown> = {};

    const at = this.pendingResume;
    const config = at ? withResumePath(this.process.config, at.stack) : this.process.config;
    await startProcess(
      fsmContext,
      config,
      (key: string, event: string | undefined = "") => {
        const node = this.byKey.get(key);
        if (!node) return [];
        return this.enter(node, event, finish);
      },
      at ? RESUME_EVENT : "",
    );
    return finished;
  }

  /**
   * The fsm stage handlers of a state: one whose returned cleanup runs on exit, and one generator
   * that runs the handlers and yields the trigger's events.
   */
  private enter(node: StateNode, event: string, finish: (r: RunResult) => void) {
    // On the resume path, a state takes the event that entered it in the run that was dumped.
    const resuming = event === RESUME_EVENT ? this.pendingResume : undefined;
    const isResumeLeaf = !!resuming && node.isLeaf && resuming.stack.at(-1) === node.key;
    const enteredBy = resuming
      ? isResumeLeaf && resuming.mode === "enter"
        ? resuming.enteredBy
        : (this.resume?.entered[node.key] ?? "")
      : event;
    if (isResumeLeaf) this.pendingResume = undefined;
    this.entered.set(node.key, enteredBy);
    const exits: Exit[] = [];
    const controller = new AbortController();
    let stack: string[] = [];
    const leave = async () => {
      controller.abort();
      for (const exit of exits.reverse()) {
        try {
          await exit();
        } catch (error) {
          console.error(`[engine] exit handler of ${node.key} failed:`, error);
        }
      }
      this.entered.delete(node.key);
      await this.emit("state:exit", { key: node.key, stack });
      if (!node.parent) {
        const status =
          this.stoppedByGuard || this.lastLeaf === this.failureState ? "failed" : "completed";
        this.status = status;
        const result: RunResult = { status, lastState: this.lastLeaf, vars: this.vars };
        await this.emit("process:end", result);
        finish(result);
      }
    };
    const runtime = this;
    return [
      (fsm: Record<string, unknown>) => {
        stack = [...((fsm[KEY_STATES] as string[]) ?? [])];
        return leave;
      },
      (fsm: Record<string, unknown>) =>
        (async function* () {
          const events =
            isResumeLeaf && resuming?.mode === "after"
              ? runtime.passThrough(node, resuming)
              : node.isLeaf && node.parent
                ? runtime.runLeaf(node, enteredBy, stack, exits, controller.signal)
                : runtime.runComposite(node, enteredBy, stack, exits, controller.signal);
          for await (const event of events) {
            if (event === undefined) {
              (fsm[KEY_TERMINATE] as () => void)();
              return;
            }
            yield event;
          }
        })(),
    ];
  }

  private makeContext(
    node: StateNode,
    enteredBy: string,
    recordDir: string,
    signal: AbortSignal,
    attempt: number,
    visits: number,
  ): ProcessContext {
    const c = node.config;
    const info: StateInfo = {
      key: node.key,
      path: node.path,
      description: c.description,
      outcome: c.outcome,
      inputs: c.inputs,
      outputs: c.outputs,
      events: c.events ?? {},
      config: c as Record<string, unknown>,
    };
    return {
      state: info,
      event: enteredBy,
      attempt,
      visits,
      visitsOf: (key) => this.visits.get(key) ?? 0,
      previousReason: attempt > 1 ? this.reasons.get(node.key) : undefined,
      vars: this.vars,
      files: this.workspace,
      changes: { files: [], variables: [] },
      record: (name, content) => this.workspace.writeText(`${recordDir}/${name}`, content),
      ask: async (request) => {
        this.workspace.writeJson(`${recordDir}/input-request.json`, request);
        const response = await this.ask(node.key, request);
        this.workspace.writeJson(`${recordDir}/input-response.json`, response ?? null);
        return response;
      },
      log: (message) => void this.emit("log", { level: "info", message, key: node.key }),
      signal,
    };
  }

  private async runHandlers(node: StateNode, ctx: ProcessContext, exits: Exit[]): Promise<void> {
    for (const layer of this.layers) {
      const handler = layer.handlers?.[node.key] ?? layer.handlers?.["*"];
      if (!handler) continue;
      try {
        const exit = await handler(ctx);
        if (typeof exit === "function") exits.push(exit);
      } catch (error) {
        throw new Error(
          `handler ${layer.name}/${node.key}: ${error instanceof Error ? error.message : error}`,
        );
      }
    }
  }

  // biome-ignore lint/correctness/useYield: a composite yields nothing itself; it holds its children until it is left
  private async *runComposite(
    node: StateNode,
    enteredBy: string,
    stack: string[],
    exits: Exit[],
    signal: AbortSignal,
  ): AsyncGenerator<string | undefined> {
    const ctx = this.makeContext(node, enteredBy, ".process/states", signal, 1, 0);
    await this.emit("state:enter", { key: node.key, stack, event: enteredBy, ctx });
    await this.runHandlers(node, ctx, exits);
  }

  /** The resume leaf of an `after` resume: it ran in the dumped run; re-yield its event. */
  private async *passThrough(
    node: StateNode,
    at: Extract<ResumePoint, { mode: "after" }>,
  ): AsyncGenerator<string | undefined> {
    this.lastLeaf = node.key;
    if (at.reason) this.reasons.set(node.key, at.reason);
    await this.emit("transition", {
      key: node.key,
      event: at.event,
      reason: at.reason,
      resumed: true,
    });
    yield at.event;
  }

  private async *runLeaf(
    node: StateNode,
    enteredBy: string,
    stack: string[],
    exits: Exit[],
    signal: AbortSignal,
  ): AsyncGenerator<string | undefined> {
    const key = node.key;
    const cfg = node.config;
    const attempt = this.lastLeaf === key ? (this.attempts.get(key) ?? 0) + 1 : 1;
    this.attempts.set(key, attempt);
    const visits = (this.visits.get(key) ?? 0) + 1;
    this.visits.set(key, visits);
    this.lastLeaf = key;
    const recordDir = `.process/stages/${String(++this.seq).padStart(3, "0")}-${key}`;
    const ctx = this.makeContext(node, enteredBy, recordDir, signal, attempt, visits);
    this.workspace.writeJson(`${recordDir}/request.json`, {
      state: key,
      path: node.path,
      enteredBy,
      attempt,
      visits,
      inputs: cfg.inputs,
      outputs: cfg.outputs,
    });
    await this.emit("state:enter", { key, stack, event: enteredBy, ctx });

    const declared = Object.keys(cfg.events ?? {});
    const fail = (reason: string) => ({ event: this.failureEvent, reason });
    let outcomes: AsyncIterable<TriggerEvent>;
    const missing = missingInputs(cfg.inputs, this.workspace, this.vars);
    if (missing.length) {
      outcomes = once(fail(`Missing required inputs: ${missing.join(", ")}`));
    } else {
      const before = snapshot(cfg.outputs, this.workspace, this.vars);
      const started = Date.now();
      let handlerError: string | undefined;
      try {
        await this.runHandlers(node, ctx, exits);
      } catch (error) {
        handlerError = error instanceof Error ? error.message : String(error);
        ctx.result = { ok: false, error: handlerError };
      }
      this.workspace.writeVars(this.vars);
      ctx.changes = diff(before, snapshot(cfg.outputs, this.workspace, this.vars));
      if (ctx.result) this.workspace.writeJson(`${recordDir}/result.json`, ctx.result);
      this.workspace.writeJson(`${recordDir}/changes.json`, ctx.changes);
      await this.emit("stage:end", {
        key,
        result: ctx.result,
        changes: ctx.changes,
        durationMs: Date.now() - started,
      });
      const trigger = this.triggers[triggerName(cfg)];
      if (handlerError) outcomes = once(fail(handlerError));
      else if (!trigger) outcomes = once(fail(`No trigger "${triggerName(cfg)}"`));
      else outcomes = guard(trigger, ctx, fail);
    }

    let yielded = false;
    const all = async function* () {
      for await (const raw of outcomes) {
        yielded = true;
        yield raw;
      }
      if (!yielded && !signal.aborted) yield fail("Trigger ended without yielding an event");
    };
    for await (const raw of all()) {
      let outcome = typeof raw === "string" ? { event: raw } : raw;
      if (outcome.event !== this.failureEvent && !declared.includes(outcome.event))
        outcome = fail(`Trigger yielded undeclared event "${outcome.event}"`);
      if (outcome.reason) this.reasons.set(key, outcome.reason);
      else this.reasons.delete(key);
      this.workspace.writeJson(`${recordDir}/event.json`, outcome);
      if (outcome.event === this.failureEvent) {
        this.vars.failure = { state: key, reason: outcome.reason ?? "failed" };
        this.workspace.writeVars(this.vars);
        // A failure while handling a failure would loop: stop instead.
        if (enteredBy === this.failureEvent && !declared.includes(this.failureEvent)) {
          await this.emit("log", { level: "error", key, message: `Stopping: ${outcome.reason}` });
          this.stoppedByGuard = true;
          yield undefined;
          return;
        }
      }
      await this.emit("transition", { key, event: outcome.event, reason: outcome.reason });
      this.lastAt = {
        mode: "after",
        stack: node.path,
        event: outcome.event,
        ...(outcome.reason ? { reason: outcome.reason } : {}),
      };
      await this.emit("step:end", {
        step: this.seq,
        key,
        path: node.path,
        event: outcome.event,
        reason: outcome.reason,
        enteredBy,
        recordDir,
      });
      yield outcome.event;
    }
  }
}

async function* once<T>(value: T): AsyncGenerator<T> {
  yield value;
}

/** Runs a trigger, turning a throw into a failure event. */
async function* guard(
  trigger: Trigger,
  ctx: ProcessContext,
  fail: (r: string) => TriggerEvent,
): AsyncGenerator<TriggerEvent> {
  try {
    yield* trigger(ctx);
  } catch (error) {
    yield fail(`Trigger threw: ${error instanceof Error ? error.message : error}`);
  }
}
