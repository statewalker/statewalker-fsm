// The process runtime: runs a process config on @statewalker/fsm. On entering a leaf it checks
// the state's declared inputs, snapshots its declared outputs, runs the stage through the
// executor registered for its kind, diffs the outputs, and asks the state's trigger for the event
// that moves the process on. Layers plug into its event bus and registries.

import { KEY_STATES, KEY_TERMINATE, startProcess } from "@statewalker/fsm";
import { indexStates } from "./config.ts";
import { diff, missingInputs, snapshot } from "./observe.ts";
import type {
  Executor,
  InputKind,
  InputProvider,
  InputRequest,
  InputResponse,
  Layer,
  ProcessEventName,
  ProcessEvents,
  ProcessStateConfig,
  RuntimeApi,
  StageContext,
  StageResult,
  StateNode,
  ToolFn,
  Trigger,
  TriggerOutcome,
  Vars,
} from "./types.ts";
import { Workspace } from "./workspace.ts";

export type RuntimeOptions = {
  config: ProcessStateConfig;
  workspace: Workspace | string;
  layers?: Layer[];
  /** Initial variables of the run (they are written to .process/vars.json). */
  vars?: Vars;
  /** The event a stage error turns into (default "failed"). */
  failureEvent?: string;
  /** The state whose completion means the run failed (default "Failed"). */
  failureState?: string;
};

export type RunResult = { status: "completed" | "failed" | "stopped"; lastState?: string; vars: Vars };

type Listener = (payload: never) => void | Promise<void>;

export class ProcessRuntime implements RuntimeApi {
  readonly config: ProcessStateConfig;
  readonly workspace: Workspace;
  readonly states: StateNode[];
  readonly failureEvent: string;
  readonly failureState: string;

  private readonly byKey = new Map<string, StateNode>();
  private readonly listeners = new Map<string, Listener[]>();
  private readonly executors = new Map<string, Executor>();
  private readonly tools = new Map<string, ToolFn>();
  private readonly triggers = new Map<string, Trigger>();
  private readonly inputKinds = new Map<string, InputKind>();
  private readonly inputProviders: InputProvider[] = [];
  private readonly layers: Layer[];
  private readonly initialVars: Vars;

  private vars: Vars = {};
  private seq = 0;
  private lastLeaf?: string;
  private readonly attempts = new Map<string, number>();
  private readonly visits = new Map<string, number>();
  private readonly reasons = new Map<string, string>();
  private terminatedByGuard = false;

  constructor(options: RuntimeOptions) {
    this.config = options.config;
    this.workspace = typeof options.workspace === "string" ? new Workspace(options.workspace) : options.workspace;
    this.states = indexStates(this.config);
    for (const node of this.states) {
      if (this.byKey.has(node.key)) throw new Error(`State key used twice: ${node.key}`);
      this.byKey.set(node.key, node);
    }
    this.layers = options.layers ?? [];
    this.initialVars = options.vars ?? {};
    this.failureEvent = options.failureEvent ?? "failed";
    this.failureState = options.failureState ?? "Failed";
    this.registerExecutor("decision", { name: "decision", run: async () => ({ ok: true }) });
    this.registerExecutor("tool", new ToolExecutor(this.tools));
    this.registerExecutor("input", new InputExecutor(this, this.inputKinds));
  }

  // ---- registries -------------------------------------------------------------------------

  getState(key: string): StateNode | undefined {
    return this.byKey.get(key);
  }
  visitsOf(key: string): number {
    return this.visits.get(key) ?? 0;
  }
  registerExecutor(kindOrName: string, executor: Executor): void {
    this.executors.set(kindOrName, executor);
  }
  registerTool(name: string, fn: ToolFn): void {
    this.tools.set(name, fn);
  }
  registerTrigger(name: string, trigger: Trigger): void {
    this.triggers.set(name, trigger);
  }
  registerInputKind(name: string, kind: InputKind): void {
    this.inputKinds.set(name, kind);
  }
  registerInputProvider(provider: InputProvider): void {
    this.inputProviders.unshift(provider);
  }
  get registeredTools(): string[] {
    return [...this.tools.keys()];
  }
  get registeredInputKinds(): string[] {
    return [...this.inputKinds.keys()];
  }
  get registeredTriggers(): Map<string, Trigger> {
    return this.triggers;
  }

  // ---- event bus --------------------------------------------------------------------------

  on<E extends ProcessEventName>(name: E, fn: (payload: ProcessEvents[E]) => void | Promise<void>): () => void {
    const list = this.listeners.get(name) ?? [];
    list.push(fn as Listener);
    this.listeners.set(name, list);
    return () => {
      const i = list.indexOf(fn as Listener);
      if (i >= 0) list.splice(i, 1);
    };
  }

  async emit<E extends ProcessEventName>(name: E, payload: ProcessEvents[E]): Promise<void> {
    for (const fn of this.listeners.get(name) ?? []) {
      try {
        await (fn as (p: ProcessEvents[E]) => void | Promise<void>)(payload);
      } catch (error) {
        console.error(`[runtime] listener of ${name} failed:`, error);
      }
    }
  }

  async requestInput(request: InputRequest): Promise<InputResponse | undefined> {
    const provider = this.inputProviders.find((p) => p.accepts(request));
    if (!provider) throw new Error(`No input provider accepts a "${request.kind}" request (state ${request.state})`);
    await this.emit("input:request", { request, provider: provider.name });
    const response = await provider.provide(request);
    await this.emit("input:response", { request, response, provider: provider.name });
    return response;
  }

  // ---- running ----------------------------------------------------------------------------

  async run(): Promise<RunResult> {
    for (const layer of this.layers) await layer.setup(this);
    // Variables are run state; files are what persist between runs.
    this.vars = { ...this.initialVars };
    this.workspace.writeVars(this.vars);
    await this.emit("process:start", { workspace: this.workspace.root, vars: this.vars });

    let finish!: (r: RunResult) => void;
    const finished = new Promise<RunResult>((r) => {
      finish = r;
    });
    const context: Record<string, unknown> = {};
    const stackOf = () => [...((context[KEY_STATES] as string[]) ?? [])];

    await startProcess(context, this.config, (key: string, event: string | undefined = "") => {
      const node = this.byKey.get(key);
      return [
        async () => {
          const stack = stackOf();
          await this.emit("state:enter", { key, stack, event });
          return async () => {
            await this.emit("state:exit", { key, stack });
            if (node && !node.parent) {
              const status = this.terminatedByGuard || this.lastLeaf === this.failureState ? "failed" : "completed";
              const result: RunResult = { status, lastState: this.lastLeaf, vars: this.vars };
              await this.emit("process:end", result);
              finish(result);
            }
          };
        },
        ...(node?.isLeaf && node.parent
          ? [
              (ctx: Record<string, unknown>) =>
                (async function* (runtime: ProcessRuntime) {
                  const next = await runtime.executeLeaf(node, event);
                  if (next === undefined) {
                    (ctx[KEY_TERMINATE] as () => void)();
                    return;
                  }
                  yield next;
                })(this),
            ]
          : []),
      ];
    });
    return finished;
  }

  /** Runs one leaf's stage and trigger; returns the event to dispatch (undefined: stop). */
  async executeLeaf(node: StateNode, enteredBy: string): Promise<string | undefined> {
    const key = node.key;
    const cfg = node.config;
    const attempt = this.lastLeaf === key ? (this.attempts.get(key) ?? 0) + 1 : 1;
    this.attempts.set(key, attempt);
    const visits = (this.visits.get(key) ?? 0) + 1;
    this.visits.set(key, visits);
    this.lastLeaf = key;
    const recordDir = `.process/stages/${String(++this.seq).padStart(3, "0")}-${key}`;
    const ctx: StageContext = {
      state: node,
      workspace: this.workspace,
      vars: this.vars,
      event: enteredBy,
      attempt,
      visits,
      previousReason: attempt > 1 ? this.reasons.get(key) : undefined,
      recordDir,
      runtime: this,
    };
    this.workspace.writeJson(`${recordDir}/request.json`, {
      state: key,
      path: node.path,
      enteredBy,
      attempt,
      visits,
      stage: cfg.stage,
      inputs: cfg.inputs,
      outputs: cfg.outputs,
    });

    let outcome: { event: string; reason?: string };
    const missing = missingInputs(cfg.inputs, this.workspace, this.vars);
    if (missing.length) {
      outcome = { event: this.failureEvent, reason: `Missing required inputs: ${missing.join(", ")}` };
    } else {
      const before = snapshot(cfg.outputs, this.workspace, this.vars);
      const kind = cfg.stage?.kind ?? "decision";
      const executor = this.executors.get(cfg.stage?.executor ?? kind) ?? this.executors.get(kind);
      const started = Date.now();
      await this.emit("stage:start", { key, kind, executor: executor?.name ?? "none", attempt, recordDir });
      let result: StageResult;
      try {
        if (!executor) throw new Error(`No executor for stage kind "${kind}"`);
        result = await executor.run(ctx);
      } catch (error) {
        result = { ok: false, error: error instanceof Error ? error.message : String(error) };
      }
      this.applyReturnedVariables(node, result);
      this.workspace.writeVars(this.vars);
      const changes = diff(before, snapshot(cfg.outputs, this.workspace, this.vars));
      this.workspace.writeJson(`${recordDir}/result.json`, result);
      this.workspace.writeJson(`${recordDir}/changes.json`, changes);
      await this.emit("stage:end", { key, result, changes, durationMs: Date.now() - started });
      outcome = await this.decide(node, { ...ctx, changes, result });
    }

    const declared = Object.keys(cfg.events ?? {});
    if (outcome.event !== this.failureEvent && !declared.includes(outcome.event)) {
      outcome = { event: this.failureEvent, reason: `Trigger returned undeclared event "${outcome.event}"` };
    }
    if (outcome.reason) this.reasons.set(key, outcome.reason);
    else this.reasons.delete(key);
    this.workspace.writeJson(`${recordDir}/event.json`, outcome);

    if (outcome.event === this.failureEvent) {
      this.vars.failure = { state: key, reason: outcome.reason ?? "stage failed" };
      this.workspace.writeVars(this.vars);
      // A failure while handling a failure would loop: stop the process instead.
      if (enteredBy === this.failureEvent && !declared.includes(this.failureEvent)) {
        await this.emit("log", { level: "error", key, message: `Stopping: ${outcome.reason}` });
        this.terminatedByGuard = true;
        return undefined;
      }
    }
    await this.emit("transition", { key, event: outcome.event, reason: outcome.reason });
    return outcome.event;
  }

  private async decide(node: StateNode, tctx: Parameters<Trigger["run"]>[0]): Promise<{ event: string; reason?: string }> {
    const name = node.config.trigger;
    const trigger = name ? this.triggers.get(name) : undefined;
    if (!trigger) return { event: this.failureEvent, reason: `No trigger registered as "${name}"` };
    try {
      const out: TriggerOutcome = await trigger.run(tctx);
      return typeof out === "string" ? { event: out } : out;
    } catch (error) {
      return { event: this.failureEvent, reason: `Trigger ${name} threw: ${error instanceof Error ? error.message : error}` };
    }
  }

  /** An agent may return `variables`; only the state's declared output variables are taken. */
  private applyReturnedVariables(node: StateNode, result: StageResult): void {
    const returned = result.data?.variables;
    if (!returned || typeof returned !== "object") return;
    const declared = new Set((node.config.outputs?.variables ?? []).map((v) => v.name));
    for (const [name, value] of Object.entries(returned as Record<string, unknown>)) {
      if (declared.has(name)) this.vars[name] = value;
      else void this.emit("log", { level: "warn", key: node.key, message: `Ignored undeclared variable "${name}"` });
    }
  }
}

/** Runs the TS function registered under the stage's `tool`. */
class ToolExecutor implements Executor {
  readonly name = "tool";
  private readonly tools: Map<string, ToolFn>;
  constructor(tools: Map<string, ToolFn>) {
    this.tools = tools;
  }
  async run(ctx: StageContext): Promise<StageResult> {
    const name = ctx.state.config.stage?.tool;
    const fn = name ? this.tools.get(name) : undefined;
    if (!fn) return { ok: false, error: `No tool registered as "${name}"` };
    return (await fn(ctx)) ?? { ok: true };
  }
}

/** Prepares an input request with the stage's input kind, asks a provider, applies the answer. */
class InputExecutor implements Executor {
  readonly name = "input";
  private readonly runtime: RuntimeApi;
  private readonly kinds: Map<string, InputKind>;
  constructor(runtime: RuntimeApi, kinds: Map<string, InputKind>) {
    this.runtime = runtime;
    this.kinds = kinds;
  }
  async run(ctx: StageContext): Promise<StageResult> {
    const stage = ctx.state.config.stage;
    const kind = stage?.request ? this.kinds.get(stage.request) : undefined;
    if (!kind) return { ok: false, error: `No input kind registered as "${stage?.request}"` };
    const request: InputRequest = {
      kind: stage?.request ?? "",
      state: ctx.state.key,
      prompt: stage?.prompt ?? "",
      payload: await kind.prepare(ctx),
      workspaceRoot: ctx.workspace.root,
    };
    ctx.workspace.writeJson(`${ctx.recordDir}/input-request.json`, request);
    const response = await this.runtime.requestInput(request);
    ctx.workspace.writeJson(`${ctx.recordDir}/input-response.json`, response ?? null);
    await kind.apply(ctx, response);
    return { ok: response !== undefined, data: response };
  }
}
