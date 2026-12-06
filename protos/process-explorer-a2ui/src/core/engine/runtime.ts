// PROTOTYPE generic process engine. No DOM, no React, no domain code.
//
// The engine loads a process (`{ root, processes }` HFSM configs) and a list of layers, and runs.
// A Run is one FsmProcess (the root process or a sub-process worker). On every state entry the
// run activates the handlers of each enabled layer for that state; on exit it deactivates them.
// Layers can be switched on and off while the run is live.
//
// A handler is `(scope) => void | cleanup | Promise | AsyncIterator<{ event, facts }>`. Handlers
// talk through the state's signals: `scope.signal(type, data)` posts one, `scope.onSignal(fn)`
// receives them, including those posted before it subscribed. Events are proposed with
// `scope.emit(event, facts)`. A run in debug mode holds each proposal as `pending` until it is
// stepped or resumed; otherwise the proposal is committed at once.
//
// Execution control, as in a code debugger: `pause()` puts every run in debug mode (runs spawned
// while paused are born in it), `resume()` takes every run out, `run.step()` lets one event of one
// run through. A breakpoint puts only the run that enters its state in debug mode.
// biome-ignore-all lint/suspicious/noExplicitAny: handler results and facts are open-ended

import { FsmProcess } from "@statewalker/fsm";
import type { EventInfo, Level, StateConfig, World } from "./types";

let nextId = 0;
const newId = (p: string) => `${p}${++nextId}`;

/** Config of the state at `path` (root key first). Unknown keys behave as plain leaves. */
export function configAt(root: StateConfig, path: string[]): StateConfig {
  let node: StateConfig = root;
  for (const key of path.slice(1)) node = node?.states?.find((s) => s.key === key) ?? { key };
  return node;
}

/** Words of a camelCase / PascalCase key: "productIdentified" → "Product Identified". */
export const humanize = (key?: string) =>
  String(key ?? "")
    .replace(/[_-]+/g, " ")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim();

/** A state's label: its `label`, else words of its key. */
export const stateLabel = (config?: StateConfig) => config?.label ?? humanize(config?.key);

const labelIndex = new WeakMap<
  StateConfig,
  { states: Map<string, string>; events: Map<string, string> }
>();
function indexOf(root: StateConfig) {
  const known = labelIndex.get(root);
  if (known) return known;
  const index = { states: new Map<string, string>(), events: new Map<string, string>() };
  const walk = (c: StateConfig) => {
    index.states.set(c.key, stateLabel(c));
    for (const [event, info] of Object.entries(c.events ?? {}))
      if (info.label) index.events.set(event, info.label);
    for (const child of c.states ?? []) walk(child);
  };
  walk(root);
  labelIndex.set(root, index);
  return index;
}

/** Label of the state `key` anywhere in `root` ("" → "end"). */
export const stateLabelOf = (root: StateConfig, key?: string) =>
  key ? (indexOf(root).states.get(key) ?? humanize(key)) : "end";

/** Label of `event` in `root`: the `label` of its event record, else words of its key. */
export const eventLabelOf = (root: StateConfig, event: string) =>
  event ? (indexOf(root).events.get(event) ?? humanize(event)) : "Start";

/** The condition record of `event` leaving a state (looked up in its leaves when composite). */
export function findEventInfo(
  config: StateConfig | undefined,
  event: string,
): EventInfo | undefined {
  if (!config) return undefined;
  if (config.events?.[event]) return config.events[event];
  for (const child of config.states ?? []) {
    const info = findEventInfo(child, event);
    if (info) return info;
  }
  return undefined;
}

export interface ChainStep {
  parentPath: string[];
  from: string;
  event: string;
  to: string;
  info?: EventInfo;
}

export interface Resolved {
  event: string;
  chain: ChainStep[];
  from: string;
  to: string;
  info?: EventInfo;
}

/**
 * Every transition reachable from the state at `path`, nearest level first per event. Mirrors the
 * engine's lookup order: (state, event) → (*, event) → (state, *) → (*, *), then up to the parent.
 */
export function availableTransitions(root: StateConfig, path: string[]): Resolved[] {
  const byEvent = new Map<string, Resolved | undefined>();
  for (let level = path.length - 1; level >= 1; level--) {
    const parent = configAt(root, path.slice(0, level));
    const key = path[level];
    for (const [from, event] of parent.transitions ?? []) {
      if (from !== key && from !== "*") continue;
      if (event === "*" || event === "") continue;
      if (byEvent.has(event)) continue;
      byEvent.set(event, resolveChain(root, path, event));
    }
  }
  return [...byEvent.values()].filter((r): r is Resolved => Boolean(r));
}

/** The chain of transitions `event` fires from `path`: inner rule first, then each bubble. */
export function resolveChain(
  root: StateConfig,
  path: string[],
  event: string,
): Resolved | undefined {
  const chain: ChainStep[] = [];
  for (let level = path.length - 1; level >= 1; level--) {
    const parentPath = path.slice(0, level);
    const parent = configAt(root, parentPath);
    const key = path[level];
    const rules = parent.transitions ?? [];
    const rule =
      rules.find(([f, e]) => f === key && e === event) ??
      rules.find(([f, e]) => f === "*" && e === event) ??
      rules.find(([f, e]) => f === key && e === "*") ??
      rules.find(([f, e]) => f === "*" && e === "*");
    if (!rule) {
      if (chain.length) break; // the previous rule went to final but nobody above handles it
      continue; // the leaf ignores it: keep looking upward
    }
    const [from, , to] = rule;
    chain.push({
      parentPath,
      from: from === "*" ? key : from,
      event,
      to,
      info: findEventInfo(configAt(root, [...parentPath, key]), event),
    });
    if (to !== "") break;
  }
  if (!chain.length) return undefined;
  return { event, chain, from: chain[0].from, to: chain[chain.length - 1].to, info: chain[0].info };
}

export interface Layer {
  id: string;
  label: string;
  description: string;
  enabled: boolean;
  handlersFor(scope: any): Array<(scope: any) => any>;
}

export interface Proposal extends Resolved {
  id: string;
  /** The state that proposed it; none for the start of a run (its entry into the first state). */
  entry?: Entry;
  facts: Record<string, unknown>;
  by: string;
  at: number;
}

export interface Signal {
  type: string;
  by: string;
  at: number;
  [k: string]: any;
}

export interface Entry {
  id: string;
  key: string;
  path: string[];
  config: StateConfig;
  active: boolean;
  layers: Map<string, { controller: AbortController; cleanups: Array<() => void> }>;
  signals: Signal[];
  listeners: Set<(s: Signal) => void>;
}

export interface LogLine {
  t: number;
  kind: string;
  text: string;
  proposal?: Proposal;
  signal?: Signal;
}

export class ProcessEngine {
  layers: Layer[];
  listeners = new Set<() => void>();
  selectedRunId?: string;
  /** State paths ("Order/Pay") where a run entering the state switches to debug mode. */
  breakpoints = new Set<string>();
  lastBreak?: { runId: string; path: string[]; at: number };
  breakpointsActive = true;
  /** New runs start in debug mode while set. */
  paused = false;
  level!: Level;
  runs = new Map<string, Run>();
  world: World;
  root?: Run;
  private scheduled = false;

  constructor({ level, layers }: { level: Level; layers: Layer[] }) {
    this.layers = layers;
    this.load(level);
  }

  load(level: Level) {
    this.stopAll();
    this.level = level;
    this.runs = new Map();
    this.world = undefined;
    this.root = undefined;
    this.changed();
  }

  start(world: World) {
    this.stopAll();
    this.runs = new Map();
    this.world = world;
    this.root = this.createRun({ config: this.level.root, label: stateLabel(this.level.root) });
    this.selectedRunId = this.root.id;
    this.root.start();
    this.changed();
  }

  stopAll() {
    for (const run of this.runs.values()) run.stop();
  }

  createRun(opts: {
    config: StateConfig;
    label: string;
    parent?: Run;
    parentState?: string;
    item?: unknown;
  }) {
    const run = new Run(this, opts);
    run.debugging = this.paused;
    this.runs.set(run.id, run);
    opts.parent?.children.push(run);
    return run;
  }

  get selected(): Run | undefined {
    return (this.selectedRunId && this.runs.get(this.selectedRunId)) || this.root;
  }

  select(runId: string) {
    this.selectedRunId = runId;
    this.changed();
  }

  layer(id: string) {
    return this.layers.find((l) => l.id === id);
  }

  setLayer(id: string, enabled: boolean) {
    const layer = this.layer(id);
    if (!layer || layer.enabled === enabled) return;
    layer.enabled = enabled;
    for (const run of this.runs.values()) run.onLayerToggled(layer);
    this.changed();
  }

  toggleBreakpoint(path: string) {
    if (!this.breakpoints.delete(path)) this.breakpoints.add(path);
    this.changed();
  }

  setBreakpointsActive(on: boolean) {
    this.breakpointsActive = on;
    this.changed();
  }

  /** Every run switches to debug mode: each holds its next event. */
  pause() {
    this.paused = true;
    for (const run of this.runs.values()) if (run.status === "running") run.debugging = true;
    this.changed();
  }

  /** Every run leaves debug mode and runs on its own (until a breakpoint). */
  resume() {
    this.paused = false;
    for (const run of this.runs.values()) run.resume();
    this.changed();
  }

  onChange(fn: () => void) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  changed() {
    if (this.scheduled) return;
    this.scheduled = true;
    queueMicrotask(() => {
      this.scheduled = false;
      for (const fn of this.listeners) fn();
    });
  }
}

export class Run {
  explorer: ProcessEngine;
  id = newId("run");
  config: StateConfig;
  label: string;
  parent?: Run;
  parentState?: string;
  item?: unknown;
  children: Run[] = [];
  stack: Entry[] = [];
  pending: Proposal[] = [];
  log: LogLine[] = [];
  outputs: Record<string, { chips: string[]; data?: unknown; at: number }> = {};
  visited = new Map<string, number>();
  taken = new Map<string, number>();
  lastTaken?: Proposal;
  status: "idle" | "running" | "done" | "stopped" = "idle";
  debugging = false;
  stepping = false;
  viz?: { active: Set<string>; trail: Array<{ key: string; at: number }> };
  done: Promise<Run>;
  private resolveDone!: (run: Run) => void;
  private fsm?: any;

  constructor(
    explorer: ProcessEngine,
    opts: {
      config: StateConfig;
      label: string;
      parent?: Run;
      parentState?: string;
      item?: unknown;
    },
  ) {
    this.explorer = explorer;
    this.config = opts.config;
    this.label = opts.label;
    this.parent = opts.parent;
    this.parentState = opts.parentState;
    this.item = opts.item;
    this.done = new Promise((resolve) => {
      this.resolveDone = resolve;
    });
  }

  get world() {
    return this.explorer.world;
  }

  get path() {
    return this.stack.map((e) => e.key);
  }

  get leaf(): Entry | undefined {
    return this.stack[this.stack.length - 1];
  }

  start() {
    this.status = "running";
    this.fsm = new FsmProcess(this.config as any);
    this.fsm.onStateCreate((state: any) => {
      state.onEnter(() => this.enter(state));
      state.onExit(() => this.exit(state));
    });
    this.fsm.onStateError((state: any, error: any) =>
      this.note("error", `${state.key}: ${error?.message ?? error}`),
    );
    // Entering the first state is the run's first event: held like any other in debug mode, so a
    // process loaded paused has run nothing yet. Its step is the root's initial transition (the
    // arrow a chart draws into the first state).
    const initial = this.config.transitions?.find(([from]) => from === "") ?? ["", "", ""];
    const info = { source: "engine", label: "Start", condition: "the process is started" };
    const step: ChainStep = {
      parentPath: [this.config.key],
      from: "",
      event: initial[1],
      to: initial[2],
      info,
    };
    const start: Proposal = {
      id: newId("p"),
      facts: {},
      by: "engine",
      at: Date.now(),
      event: "",
      chain: [step],
      from: "",
      to: initial[2],
      info,
    };
    if (this.debugging && !this.stepping) {
      this.pending.push(start);
      this.explorer.changed();
    } else this.commit(start);
  }

  stop() {
    if (this.status !== "running") return;
    this.status = "stopped";
    this.pending = [];
    for (const child of this.children) child.stop();
    this.fsm?.shutdown();
  }

  stateLabel(key?: string) {
    return stateLabelOf(this.config, key);
  }

  eventLabel(event: string) {
    return eventLabelOf(this.config, event);
  }

  note(kind: string, text: string, extra?: Partial<LogLine>) {
    this.log.push({ t: Date.now(), kind, text, ...extra });
    this.explorer.changed();
  }

  private enter(state: any) {
    const path: string[] = [];
    for (let s = state; s; s = s.parent) path.unshift(s.key);
    const entry: Entry = {
      id: newId("e"),
      key: state.key,
      path,
      config: configAt(this.config, path),
      active: true,
      layers: new Map(),
      signals: [],
      listeners: new Set(),
    };
    this.stack.push(entry);
    this.visited.set(state.key, (this.visited.get(state.key) ?? 0) + 1);
    this.note("enter", path.map((k) => this.stateLabel(k)).join(" › "));
    if (this.explorer.breakpointsActive && this.explorer.breakpoints.has(path.join("/"))) {
      this.debugging = true;
      this.explorer.lastBreak = { runId: this.id, path, at: Date.now() };
      this.note("break", `Breakpoint: ${path.map((k) => this.stateLabel(k)).join(" › ")}`);
    }
    for (const layer of this.explorer.layers) if (layer.enabled) this.activate(entry, layer);
  }

  private exit(state: any) {
    const entry = this.stack.pop();
    if (!entry || entry.key !== state.key) return;
    entry.active = false;
    for (const layerId of [...entry.layers.keys()].reverse()) this.deactivate(entry, layerId);
    this.pending = this.pending.filter((p) => p.entry !== entry);
    if (this.stack.length === 0) {
      if (this.status === "running") this.status = "done";
      this.note("end", `${this.label} ended`);
      this.resolveDone(this);
    }
  }

  onLayerToggled(layer: Layer) {
    if (this.status !== "running") return;
    if (layer.enabled) for (const entry of this.stack) this.activate(entry, layer);
    else for (const entry of [...this.stack].reverse()) this.deactivate(entry, layer.id);
  }

  private activate(entry: Entry, layer: Layer) {
    const controller = new AbortController();
    const slot = { controller, cleanups: [] as Array<() => void> };
    entry.layers.set(layer.id, slot);
    const scope = this.scope(entry, layer, controller.signal);
    for (const handler of layer.handlersFor(scope) ?? []) {
      let result: any;
      try {
        result = handler(scope);
      } catch (error: any) {
        this.note("error", `${layer.id}/${entry.key}: ${error.message}`);
        continue;
      }
      this.adopt(result, slot, entry, layer);
    }
  }

  private adopt(
    result: any,
    slot: { controller: AbortController; cleanups: Array<() => void> },
    entry: Entry,
    layer: Layer,
  ) {
    if (!result) return;
    if (typeof result === "function") slot.cleanups.push(result);
    else if (typeof result.then === "function")
      result.then(
        (r: any) =>
          slot.controller.signal.aborted
            ? typeof r === "function" && r()
            : this.adopt(r, slot, entry, layer),
        (error: any) =>
          error?.name !== "AbortError" &&
          this.note("error", `${layer.id}/${entry.key}: ${error.message}`),
      );
    else if (typeof result[Symbol.asyncIterator] === "function") {
      slot.cleanups.push(() => result.return?.());
      (async () => {
        try {
          for await (const value of result) {
            if (slot.controller.signal.aborted) break;
            const { event, facts } =
              typeof value === "string" ? { event: value, facts: undefined } : value;
            this.propose(entry, event, facts, layer.id);
          }
        } catch (error: any) {
          if (error?.name !== "AbortError")
            this.note("error", `${layer.id}/${entry.key}: ${error.message}`);
        }
      })();
    }
  }

  private deactivate(entry: Entry, layerId: string) {
    const slot = entry.layers.get(layerId);
    if (!slot) return;
    entry.layers.delete(layerId);
    slot.controller.abort();
    for (const fn of slot.cleanups.reverse()) {
      try {
        fn();
      } catch (error: any) {
        this.note("error", `${layerId}/${entry.key} cleanup: ${error.message}`);
      }
    }
  }

  /** The scope a handler receives (public only so its type can be named: `Scope`). */
  scope(entry: Entry, layer: Layer, signal: AbortSignal) {
    // biome-ignore lint/complexity/noUselessThisAlias: the scope's methods read as "the run"
    const run = this;
    const explorer = this.explorer;
    return {
      run,
      explorer,
      entry,
      key: entry.key,
      path: entry.path,
      config: entry.config,
      isLeaf: !entry.config.states?.length,
      world: explorer.world,
      item: run.item,
      /** Aborted when the state is left. */
      abortSignal: signal,
      emit: (event: string, facts?: Record<string, unknown>) =>
        run.propose(entry, event, facts, layer.id),
      /** Post a signal to this state: { type, ...data }. Every handler of the state can receive it. */
      signal: (type: string, data: Record<string, any> = {}) => {
        if (!entry.active) return;
        const sig: Signal = { type, ...data, by: layer.id, at: Date.now() };
        entry.signals.push(sig);
        run.note(
          "signal",
          `${entry.key}: ${type}${data.name ? ` ${data.name}` : ""} (${layer.id})`,
          { signal: sig },
        );
        for (const fn of [...entry.listeners]) fn(sig);
      },
      /** Receive this state's signals, starting with those already posted. Returns the unsubscribe. */
      onSignal: (fn: (s: Signal) => void) => {
        entry.listeners.add(fn);
        for (const sig of [...entry.signals]) if (entry.listeners.has(fn)) fn(sig);
        return () => entry.listeners.delete(fn);
      },
      /** Record data the state produced: chips are drawn on its node. */
      output: (chips: string[], data?: unknown) => {
        run.outputs[entry.key] = { chips, data, at: Date.now() };
        explorer.changed();
      },
      changed: () => explorer.changed(),
      /** Await `promise`, but reject with AbortError as soon as this state is left. */
      await: <T>(promise: Promise<T> | T) =>
        new Promise<T>((resolve, reject) => {
          if (signal.aborted) return reject(abortError());
          signal.addEventListener("abort", () => reject(abortError()), { once: true });
          Promise.resolve(promise).then(resolve, reject);
        }),
      /** Start one sub-process per item and wait for all of them. Stopped if this state exits. */
      spawn: async (processKey: string, items: unknown[], labelOf: (item: any) => string) => {
        const config = explorer.level.processes[processKey];
        const children = items.map((item) =>
          explorer.createRun({
            config,
            label: `${stateLabel(config)} · ${labelOf(item)}`,
            parent: run,
            parentState: entry.key,
            item,
          }),
        );
        signal.addEventListener(
          "abort",
          () => {
            for (const c of children) c.stop();
          },
          { once: true },
        );
        explorer.changed();
        for (const c of children) c.start();
        return Promise.all(children.map((c) => c.done));
      },
    };
  }

  /** Every event the current stack can take, with its condition and chain. */
  candidates(): Resolved[] {
    return this.stack.length ? availableTransitions(this.config, this.path) : [];
  }

  propose(entry: Entry, event: string, facts: Record<string, unknown> = {}, by = "user") {
    if (!entry?.active) return;
    const resolved = resolveChain(this.config, this.path, event);
    if (!resolved) {
      this.note(
        "ignored",
        `${this.eventLabel(event)} — no transition from ${this.stateLabel(this.leaf?.key)}`,
      );
      return;
    }
    if (this.pending.some((p) => p.entry === entry && p.event === event)) return;
    const proposal: Proposal = { id: newId("p"), entry, facts, by, at: Date.now(), ...resolved };
    this.note("proposed", `${this.eventLabel(event)} by ${by}`, { proposal });
    if (this.debugging && !this.stepping) {
      this.pending.push(proposal);
      this.explorer.changed();
    } else this.commit(proposal);
  }

  /** Leave debug mode and release what is held. */
  resume() {
    this.debugging = false;
    this.stepping = false;
    for (const p of [...this.pending]) this.commit(p);
    this.explorer.changed();
  }

  /** One event through, staying in debug mode: the oldest held one, else the next proposed. */
  step() {
    if (this.pending.length) this.commit(this.pending[0]);
    else this.stepping = true;
    this.explorer.changed();
  }

  /** User-fired event from the debugger: goes straight in, recorded as forced. */
  force(event: string) {
    const entry = this.leaf;
    const resolved = resolveChain(this.config, this.path, event);
    if (!entry || !resolved) return;
    this.commit({
      id: newId("p"),
      entry,
      facts: { "fired by": "debugger (forced)" },
      by: "debugger",
      at: Date.now(),
      ...resolved,
    });
  }

  commit(proposal: Proposal) {
    this.stepping = false;
    this.pending = this.pending.filter((p) => p !== proposal);
    if (proposal.entry && !proposal.entry.active) return this.explorer.changed();
    for (const step of proposal.chain) {
      const key = `${step.parentPath.join("/")}|${step.from}|${step.event}|${step.to}`;
      this.taken.set(key, (this.taken.get(key) ?? 0) + 1);
    }
    this.lastTaken = proposal;
    if (!proposal.event) this.note("start", `Start: ${this.stateLabel(proposal.to)}`, { proposal });
    else
      this.note(
        "event",
        `${this.eventLabel(proposal.event)}: ${this.stateLabel(proposal.from)} → ${this.stateLabel(proposal.to)}`,
        { proposal },
      );
    this.fsm.dispatch(proposal.event);
  }
}

/** What every handler (action, trigger, UI, autopilot) receives for its state. */
export type Scope = ReturnType<Run["scope"]>;

function abortError() {
  const error = new Error("aborted");
  error.name = "AbortError";
  return error;
}
