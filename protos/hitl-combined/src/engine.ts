// PROTOTYPE - throwaway. The engine: runs a process on @statewalker/fsm, keeps the state data of
// its active states, accepts versioned writes, and lets triggers watching the data propose events.
// The whole of it (states, state data, process variables) serializes to one JSON string.

import { FsmProcess, type FsmState, type FsmStateConfig } from "@statewalker/fsm";
import {
  type DisplayBlock,
  type InputRequest,
  type Intent,
  type StateData,
  validate,
  type WriteRequest,
  type WriteResult,
} from "./state-data.ts";

/** What a state's code sees while the state is active. */
export interface StateContext {
  readonly run: string;
  readonly instance: number;
  /** Process variables; stored in the root state's snapshot. */
  readonly vars: Record<string, unknown>;
  /** Declares (or replaces) the entry `key` of this state's data. */
  declare(
    key: string,
    entry: {
      blocks?: DisplayBlock[];
      request?: Omit<InputRequest, "status">;
      intents?: Omit<Intent, "calls">[];
    },
  ): void;
  get(key: string): StateData | undefined;
}

/** A state of a process: declares its data on entry; its trigger watches that data. */
export interface StateDef {
  enter?(ctx: StateContext): void;
  /** Called after every accepted write to this state's data; returns the event to dispatch. */
  trigger?(ctx: StateContext): string | undefined;
  /** A rule beyond the schema (cross-field); returns the problem, if any. */
  check?(key: string, answer: Record<string, unknown>): string | undefined;
}

export interface ProcessDef {
  config: FsmStateConfig;
  states: Record<string, StateDef>;
}

export type StateDataChange =
  | { type: "set"; data: StateData }
  | { type: "removed"; address: string };

interface Active {
  def: StateDef;
  ctx: StateContext;
  addresses: Set<string>;
}

export interface EngineOptions {
  now?: () => string;
}

export class Engine {
  private readonly fsm: FsmProcess;
  private readonly entries = new Map<string, StateData>();
  private readonly owners = new Map<string, Active>();
  private readonly listeners = new Set<(change: StateDataChange) => void>();
  private readonly now: () => string;
  private vars: Record<string, unknown> = {};
  private seq = 0;
  private stopped = false;

  private constructor(
    private readonly def: ProcessDef,
    private run: string,
    options: EngineOptions,
  ) {
    this.now = options.now ?? (() => new Date().toISOString());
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

  /** The whole process as one JSON string. */
  async snapshot(): Promise<string> {
    await this.fsm.whenIdle();
    return JSON.stringify(await this.fsm.dump());
  }

  /** Stops the engine without exiting its states; returns its snapshot. */
  async stop(): Promise<string> {
    const snapshot = await this.snapshot();
    this.stopped = true;
    this.listeners.clear();
    return snapshot;
  }

  /** Active state keys, root first. */
  get states(): string[] {
    const keys: string[] = [];
    for (let s = this.fsm.state; s; s = s.parent) keys.unshift(s.key);
    return keys;
  }

  get(address: string) {
    return this.entries.get(address);
  }

  /** Observes state data: every current entry first, then each change. */
  observe(listener: (change: StateDataChange) => void): () => void {
    for (const data of this.entries.values()) listener({ type: "set", data });
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /** A versioned write. The checks run synchronously, so the first accepted write wins. */
  async write(w: WriteRequest): Promise<WriteResult> {
    const d = this.entries.get(w.address);
    const owner = this.owners.get(w.address);
    if (!d || !owner || this.stopped) return { accepted: false, refusal: "gone" };
    if (w.version !== d.version) return { accepted: false, refusal: "stale" };
    const at = this.now();
    let next: StateData;
    if (w.op === "intent") {
      const intent = d.intents.find((i) => i.name === w.name);
      if (!intent) return { accepted: false, refusal: "not-writable" };
      const problem = validate(intent.input, w.input);
      if (problem) return { accepted: false, refusal: "invalid", detail: problem };
      const calls = [...intent.calls, { input: w.input, by: w.by, at }];
      next = { ...d, intents: d.intents.map((i) => (i === intent ? { ...i, calls } : i)) };
    } else {
      const r = d.request;
      if (r?.status !== "open") return { accepted: false, refusal: "not-writable" };
      if (r.addressee && r.addressee.kind !== w.by.kind) {
        return { accepted: false, refusal: "not-writable", detail: `for ${r.addressee.kind}` };
      }
      if (w.op === "answer") {
        const problem = validate(r.schema, w.value) ?? owner.def.check?.(d.key, w.value);
        if (problem) return { accepted: false, refusal: "invalid", detail: problem };
        next = {
          ...d,
          request: { ...r, status: "answered", answer: w.value, answeredBy: w.by, answeredAt: at },
        };
      } else {
        next = {
          ...d,
          request: { ...r, status: "declined", reason: w.reason, answeredBy: w.by, answeredAt: at },
        };
      }
    }
    next.version = d.version + 1;
    this.set(next);
    const event = owner.def.trigger?.(owner.ctx);
    if (event) await this.fsm.dispatch(event);
    return { accepted: true, version: next.version };
  }

  private set(data: StateData) {
    this.entries.set(data.address, data);
    for (const l of [...this.listeners]) l({ type: "set", data });
  }

  private remove(address: string) {
    this.entries.delete(address);
    this.owners.delete(address);
    for (const l of [...this.listeners]) l({ type: "removed", address });
  }

  private attach(state: FsmState) {
    if (!state.parent) {
      state.dump((_, data) => {
        Object.assign(data, { run: this.run, seq: this.seq, vars: this.vars });
      });
      state.restore((_, data) => {
        this.run = data.run as string;
        this.seq = data.seq as number;
        this.vars = data.vars as Record<string, unknown>;
      });
      return;
    }
    const def = this.def.states[state.key] ?? {};
    let active: Active | undefined;
    state.onEnter(() => {
      active = this.activate(def, state.key, ++this.seq);
      def.enter?.(active.ctx);
    });
    state.onExit(() => {
      for (const address of active?.addresses ?? []) this.remove(address);
    });
    state.dump((_, data) => {
      data.instance = active?.ctx.instance;
      data.entries = [...(active?.addresses ?? [])].map((a) => this.entries.get(a));
    });
    state.restore((_, data) => {
      active = this.activate(def, state.key, data.instance as number);
      for (const entry of data.entries as StateData[]) {
        active.addresses.add(entry.address);
        this.owners.set(entry.address, active);
        this.set(entry);
      }
    });
  }

  private activate(def: StateDef, stateKey: string, instance: number): Active {
    const engine = this;
    const prefix = `${this.run}/${instance}/${stateKey}`;
    const active: Active = {
      def,
      addresses: new Set(),
      ctx: {
        run: this.run,
        instance,
        get vars() {
          return engine.vars;
        },
        get: (key) => this.entries.get(`${prefix}/${key}`),
        declare: (key, entry) => {
          const address = `${prefix}/${key}`;
          const prev = this.entries.get(address);
          active.addresses.add(address);
          this.owners.set(address, active);
          this.set({
            address,
            run: this.run,
            instance,
            state: stateKey,
            key,
            version: (prev?.version ?? 0) + 1,
            blocks: entry.blocks ?? [],
            request: entry.request ? { ...entry.request, status: "open" } : undefined,
            intents: (entry.intents ?? []).map((i) => ({ ...i, calls: [] })),
          });
        },
      },
    };
    return active;
  }
}
