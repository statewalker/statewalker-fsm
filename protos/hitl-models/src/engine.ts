// PROTOTYPE - throwaway. The engine: runs a process on @statewalker/fsm. Each active state's
// models are registered once in the keyed slot `fsm-process:state-data` on entry and disposed on
// exit; changes notify through the model's `onUpdate`. The engine is the models' backend: draft
// writes (last writer wins) and action runs (versioned, first accepted wins) land here.
// Everything (states, models with their drafts, process variables) serializes to one JSON string.

import { FsmProcess, type FsmState, type FsmStateConfig } from "@statewalker/fsm";
import { Slots } from "@statewalker/shared-slots";
import {
  type Answerer,
  type Block,
  type DisplayModel,
  type FormModel,
  isForm,
  type ModelBackend,
  modelFromJSON,
  modelSlot,
  type Refusal,
  type WriteResult,
} from "./models.ts";
import type { AnswerSchema, Rule } from "./schema.ts";

type Event = string | undefined | void;
export type ActionHandler = (
  input: Record<string, unknown>,
  by: Answerer,
) => Event | Promise<Event>;
export type AnswerHandler = (answer: Record<string, unknown>, by: Answerer) => Event;

export interface ActionDecl {
  label: string;
  handler: ActionHandler;
}

export interface AskOptions {
  kind: string;
  message: string;
  schema: AnswerSchema;
  default?: Record<string, unknown>;
  addressee?: { kind: string };
  /** Cross-field rules, as data. */
  rules?: Rule[];
  blocks?: Block[];
  actions?: Record<string, ActionDecl>;
}

export interface ShowHandle<M extends DisplayModel = DisplayModel> {
  readonly model: M;
  update(blocks: Block[]): void;
}

export interface AskHandle extends ShowHandle<FormModel> {
  /** The state's reaction to the accepted answer; returns the event to dispatch. */
  onAnswer(fn: AnswerHandler): void;
}

/** What a state's code sees while the state is active. */
export interface StateContext {
  readonly run: string;
  readonly instance: number;
  /** Process variables; stored in the root state's snapshot. */
  readonly vars: Record<string, unknown>;
  /** True while `enter` runs again after a restore: handles bind to the restored models. */
  readonly restoring: boolean;
  show(
    key: string,
    blocks: Block[],
    options?: { actions?: Record<string, ActionDecl> },
  ): ShowHandle;
  ask(key: string, options: AskOptions): AskHandle;
  /** A state-level action (on the state's `actions` model). */
  action(name: string, options: { label: string }, handler: ActionHandler): void;
}

/** A state of a process. `enter` runs on entry, and again after a restore to rebind handlers. */
export interface StateDef {
  enter?(ctx: StateContext): void;
}

export interface ProcessDef {
  config: FsmStateConfig;
  states: Record<string, StateDef>;
}

interface Active {
  def: StateDef;
  ctx: StateContext;
  addresses: Set<string>;
  restoring: boolean;
}

interface Live {
  model: DisplayModel;
  handlers: Map<string, ActionHandler>;
  onAnswer?: AnswerHandler;
  dispose: () => void;
}

export interface EngineOptions {
  now?: () => string;
  slots?: Slots;
}

const actionJSON = (name: string, label: string) => ({
  name,
  label,
  enabled: true,
  status: "idle",
  error: "",
});

export class Engine implements ModelBackend {
  readonly slots: Slots;
  private readonly fsm: FsmProcess;
  private readonly live = new Map<string, Live>();
  private readonly now: () => string;
  private vars: Record<string, unknown> = {};
  private seq = 0;
  private stopped = false;

  private constructor(
    private readonly def: ProcessDef,
    private run_: string,
    options: EngineOptions,
  ) {
    this.now = options.now ?? (() => new Date().toISOString());
    this.slots = options.slots ?? new Slots();
    this.fsm = new FsmProcess(def.config);
    this.fsm.onStateCreate((state) => this.attach(state));
  }

  static async start(def: ProcessDef, run: string, options: EngineOptions = {}) {
    const engine = new Engine(def, run, options);
    await engine.fsm.dispatch("");
    return engine;
  }

  static async restore(def: ProcessDef, snapshot: string, options: EngineOptions = {}) {
    const engine = new Engine(def, "", options);
    await engine.fsm.restore(JSON.parse(snapshot));
    return engine;
  }

  async snapshot(): Promise<string> {
    await this.fsm.whenIdle();
    return JSON.stringify(await this.fsm.dump());
  }

  /** Stops without exiting the states (nothing is withdrawn); later writes are refused `gone`. */
  async stop(): Promise<string> {
    const snapshot = await this.snapshot();
    this.stopped = true;
    return snapshot;
  }

  get states(): string[] {
    const keys: string[] = [];
    for (let s = this.fsm.state; s; s = s.parent) keys.unshift(s.key);
    return keys;
  }

  get(address: string): DisplayModel | undefined {
    return this.live.get(address)?.model;
  }

  // --- ModelBackend -------------------------------------------------------------------------

  async setField(address: string, name: string, value: unknown, by: Answerer) {
    const l = this.stopped ? undefined : this.live.get(address);
    if (!l) return refused("gone");
    const m = l.model;
    const field = isForm(m) ? m.fields[name] : undefined;
    if (!isForm(m) || !field || !m.isOpen) return refused("not-writable");
    if (m.addressee && m.addressee.kind !== by.kind) {
      return refused("not-writable", `for ${m.addressee.kind}`);
    }
    field.value = value;
    // A new draft clears the last failed run: its reason was about other values.
    for (const a of Object.values(m.actions)) {
      if (a.status === "failed") Object.assign(a, { status: "idle", error: "" });
    }
    m.revalidate();
    return this.bump(m);
  }

  async run(
    address: string,
    name: string,
    input: Record<string, unknown>,
    by: Answerer,
    version?: number,
  ): Promise<WriteResult> {
    const l = this.stopped ? undefined : this.live.get(address);
    if (!l) return refused("gone");
    const m = l.model;
    const action = m.actions[name];
    if (!action) return refused("not-writable", `no action ${name}`);
    const refuse = (refusal: Refusal, detail?: string): WriteResult => {
      // A refusal shows on the action while the model is open; a closed form keeps "done".
      if (m.isOpen && this.live.get(address) === l) {
        Object.assign(action, {
          status: "failed",
          error: detail ? `${refusal}: ${detail}` : refusal,
        });
        if (isForm(m)) m.revalidate();
        this.bump(m);
      }
      return refused(refusal, detail);
    };
    if (version !== undefined && version !== m.version) return refuse("stale");
    if (!m.isOpen) return refuse("not-writable", "answered");
    if (isForm(m) && m.addressee && m.addressee.kind !== by.kind) {
      return refuse("not-writable", `for ${m.addressee.kind}`);
    }
    if (action.status === "running") return refuse("stale", "running");
    let event: Event;
    if (isForm(m) && name === "submit") {
      // Checks and the answer are synchronous: of two runs sent in one turn the first wins.
      const answer = { ...m.values, ...input };
      const problem = Object.values(m.check(answer))[0];
      if (problem) return refuse("invalid", problem);
      for (const [k, v] of Object.entries(answer)) if (m.fields[k]) m.fields[k].value = v;
      Object.assign(m, { status: "answered", answer, answeredBy: by, answeredAt: this.now() });
      Object.assign(action, { status: "done", error: "" });
      m.revalidate();
      this.bump(m);
      event = l.onAnswer?.(answer, by);
    } else {
      const handler = l.handlers.get(name);
      if (!handler) return refuse("not-writable", `no handler for ${name}`);
      Object.assign(action, { status: "running", error: "" });
      this.bump(m);
      try {
        event = await handler(input, by);
      } catch (error) {
        return refuse("invalid", String((error as Error).message ?? error));
      }
      Object.assign(action, { status: "done" });
      this.bump(m);
    }
    const accepted: WriteResult = { accepted: true, version: m.version };
    if (event) await this.fsm.dispatch(event);
    return accepted;
  }

  // --- states -------------------------------------------------------------------------------

  private bump(m: DisplayModel): WriteResult {
    m.version += 1;
    m.notify();
    return { accepted: true, version: m.version };
  }

  private attach(state: FsmState) {
    if (!state.parent) {
      state.dump((_, data) => {
        Object.assign(data, { run: this.run_, seq: this.seq, vars: this.vars });
      });
      state.restore((_, data) => {
        this.run_ = data.run as string;
        this.seq = data.seq as number;
        this.vars = data.vars as Record<string, unknown>;
      });
      return;
    }
    const def = this.def.states[state.key] ?? {};
    let active: Active | undefined;
    state.onEnter(() => {
      active = this.activate(def, state.key, ++this.seq, false);
      def.enter?.(active.ctx);
    });
    state.onExit(() => {
      for (const address of active?.addresses ?? []) {
        this.live.get(address)?.dispose();
        this.live.delete(address);
      }
    });
    state.dump((_, data) => {
      data.instance = active?.ctx.instance;
      data.models = [...(active?.addresses ?? [])].map((a) => this.live.get(a)?.model.toJSON());
    });
    state.restore((_, data) => {
      active = this.activate(def, state.key, data.instance as number, true);
      for (const json of data.models as Record<string, unknown>[]) {
        this.install(active, modelFromJSON(json, this));
      }
      def.enter?.(active.ctx); // rebinds handlers to the restored models
      active.restoring = false;
    });
  }

  private install(active: Active, model: DisplayModel): Live {
    const live: Live = {
      model,
      handlers: new Map(),
      dispose: this.slots.register(modelSlot, model.address, model),
    };
    this.live.set(model.address, live);
    active.addresses.add(model.address);
    return live;
  }

  private activate(def: StateDef, stateKey: string, instance: number, restoring: boolean): Active {
    const engine = this;
    const prefix = `${this.run_}/${instance}/${stateKey}`;
    const base = (key: string) => ({
      address: `${prefix}/${key}`,
      run: this.run_,
      instance,
      state: stateKey,
      key,
      version: 1,
    });
    // After a restore, the model is the snapshot's: `enter` only gets a handle on it.
    const existing = (key: string) =>
      active.restoring ? this.live.get(`${prefix}/${key}`) : undefined;
    const bind = (l: Live, actions: Record<string, ActionDecl> = {}) => {
      for (const [name, a] of Object.entries(actions)) l.handlers.set(name, a.handler);
    };
    const actionsJSON = (actions: Record<string, ActionDecl> = {}) =>
      Object.fromEntries(Object.entries(actions).map(([n, a]) => [n, actionJSON(n, a.label)]));
    const handle = (l: Live) => ({
      model: l.model,
      update: (blocks: Block[]) => {
        l.model.blocks = blocks;
        this.bump(l.model);
      },
    });

    const active: Active = {
      def,
      addresses: new Set(),
      restoring,
      ctx: {
        run: this.run_,
        instance,
        get vars() {
          return engine.vars;
        },
        get restoring() {
          return active.restoring;
        },
        show: (key, blocks, options = {}) => {
          const json = {
            type: "display",
            ...base(key),
            blocks,
            actions: actionsJSON(options.actions),
          };
          const l = existing(key) ?? this.install(active, modelFromJSON(json, this));
          bind(l, options.actions);
          return handle(l);
        },
        ask: (key, o) => {
          let l = existing(key);
          if (!l) {
            const json = {
              type: "form",
              ...base(key),
              blocks: o.blocks ?? [],
              actions: { submit: actionJSON("submit", "Submit"), ...actionsJSON(o.actions) },
              id: key,
              kind: o.kind,
              message: o.message,
              schema: o.schema,
              default: o.default ?? null,
              addressee: o.addressee ?? null,
              rules: o.rules ?? [],
              status: "open",
              answer: null,
              answeredBy: null,
              answeredAt: null,
              fields: Object.fromEntries(
                Object.entries(o.schema.properties).map(([name, schema]) => [
                  name,
                  { name, schema, value: o.default?.[name] ?? null, error: "" },
                ]),
              ),
            };
            const model = modelFromJSON(json, this) as FormModel;
            model.revalidate();
            l = this.install(active, model);
          }
          bind(l, o.actions);
          const live = l;
          return {
            ...handle(live),
            model: live.model as FormModel,
            onAnswer: (fn) => {
              live.onAnswer = fn;
            },
          };
        },
        action: (name, { label }, handler) => {
          const key = "actions";
          const l =
            this.live.get(`${prefix}/${key}`) ??
            this.install(active, modelFromJSON({ type: "display", ...base(key) }, this));
          l.handlers.set(name, handler);
          if (!l.model.actions[name]) {
            const actions = {
              ...(l.model.toJSON().actions as object),
              [name]: actionJSON(name, label),
            };
            l.model.update({ actions });
          }
        },
      },
    };
    return active;
  }
}

const refused = (refusal: Refusal, detail?: string): WriteResult =>
  detail ? { accepted: false, refusal, detail } : { accepted: false, refusal };
