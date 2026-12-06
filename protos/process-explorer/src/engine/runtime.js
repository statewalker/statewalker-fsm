// PROTOTYPE generic process engine — the part worth lifting. No DOM, no domain code.
//
// The engine loads a process (`{ root, processes }` HFSM configs) and a list of layers, and runs.
// A Run is one FsmProcess (the root process or a sub-process worker). On every state entry the
// run activates the handlers of each enabled layer for that state; on exit it deactivates them.
// Layers can be switched on and off while the run is live: switching on activates the layer for
// every state already on the stack, switching off deactivates it.
//
// A handler is `(scope) => void | cleanup | Promise | AsyncIterator<{ event, facts }>`.
// Handlers talk to each other through the state's signals: `scope.signal(type, data)` posts one
// (an action's result, a user's intent), `scope.onSignal(fn)` receives them, including those
// posted before it subscribed. Events are proposed with `scope.emit(event, facts)`; `facts` are
// the observed values that made the condition true. A run in debug mode holds each proposal as
// `pending` until it is stepped or resumed; otherwise the proposal is committed at once.
//
// Execution control, as in a code debugger: `pause()` puts every run in debug mode (and runs
// spawned while paused are born in it), `resume()` takes every run out, `run.step()` lets one
// event of one run through. A breakpoint puts only the run that enters its state in debug mode.

import { FsmProcess } from "@statewalker/fsm";

let nextId = 0;
const newId = (p) => `${p}${++nextId}`;

/** Config of the state at `path` (root key first). Unknown keys behave as plain leaves. */
export function configAt(root, path) {
  let node = root;
  for (const key of path.slice(1)) node = node?.states?.find((s) => s.key === key) ?? { key };
  return node;
}

/** Words of a camelCase / PascalCase key: "productIdentified" → "Product Identified". */
export const humanize = (key) =>
  String(key ?? "")
    .replace(/[_-]+/g, " ")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim();

/** A state's label: its `label`, else words of its key. */
export const stateLabel = (config) => config?.label ?? humanize(config?.key);

const labelIndex = new WeakMap();
function indexOf(root) {
  if (labelIndex.has(root)) return labelIndex.get(root);
  const index = { states: new Map(), events: new Map() };
  const walk = (c) => {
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
export const stateLabelOf = (root, key) =>
  key ? (indexOf(root).states.get(key) ?? humanize(key)) : "end";

/** Label of `event` in `root`: the `label` of its event record, else words of its key. */
export const eventLabelOf = (root, event) => indexOf(root).events.get(event) ?? humanize(event);

/** The condition record of `event` leaving state `from` (looked up in its leaves when composite). */
export function findEventInfo(config, event) {
  if (!config) return undefined;
  if (config.events?.[event]) return config.events[event];
  for (const child of config.states ?? []) {
    const info = findEventInfo(child, event);
    if (info) return info;
  }
  return undefined;
}

/**
 * Every transition reachable from the state at `path`, nearest level first per event, with the
 * chain it bubbles through when its target is final. Mirrors the engine's lookup order:
 * (state, event) → (*, event) → (state, *) → (*, *), then up to the parent.
 */
export function availableTransitions(root, path) {
  const byEvent = new Map();
  for (let level = path.length - 1; level >= 1; level--) {
    const parentPath = path.slice(0, level);
    const parent = configAt(root, parentPath);
    const key = path[level];
    for (const [from, event] of parent.transitions ?? []) {
      if (from !== key && from !== "*") continue;
      if (event === "*" || event === "") continue;
      if (byEvent.has(event)) continue;
      byEvent.set(event, resolveChain(root, path, event));
    }
  }
  return [...byEvent.values()].filter(Boolean);
}

/** The chain of transitions `event` fires from `path`: inner rule first, then each bubble. */
export function resolveChain(root, path, event) {
  const chain = [];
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

export class ProcessEngine {
  /** @param level { root, processes } — the configs to run; @param layers handler layers */
  constructor({ level, layers }) {
    this.layers = layers; // [{ id, label, enabled, handlersFor(scope) => handler[] }]
    this.listeners = new Set();
    this.selectedRunId = undefined;
    // State paths ("Order/Pay", "Pack/Wrap") where a run entering the state switches to its own
    // debug mode. A path names a state of one config, so it applies to every worker of that type.
    this.breakpoints = new Set();
    this.lastBreak = undefined; // { runId, path, at } of the latest hit
    this.breakpointsActive = true; // off: breakpoints stay listed but nothing stops on them
    this.paused = false; // new runs start in debug mode while set
    this.load(level);
  }

  load(level) {
    this.stopAll();
    this.level = level;
    this.runs = new Map();
    this.world = undefined;
    this.root = undefined;
    this.changed();
  }

  start(world) {
    this.stopAll();
    this.runs = new Map();
    this.world = world;
    this.root = this.createRun({ config: this.level.root, label: stateLabel(this.level.root) });
    this.selectedRunId = this.root.id;
    this.root.start();
    this.changed();
  }

  stopAll() {
    for (const run of this.runs?.values() ?? []) run.stop();
  }

  createRun({ config, label, parent, parentState, item }) {
    const run = new Run(this, { config, label, parent, parentState, item });
    run.debugging = this.paused;
    this.runs.set(run.id, run);
    parent?.children.push(run);
    return run;
  }

  get selected() {
    return this.runs.get(this.selectedRunId) ?? this.root;
  }

  select(runId) {
    this.selectedRunId = runId;
    this.changed();
  }

  layer(id) {
    return this.layers.find((l) => l.id === id);
  }

  setLayer(id, enabled) {
    const layer = this.layer(id);
    if (!layer || layer.enabled === enabled) return;
    layer.enabled = enabled;
    for (const run of this.runs.values()) run.onLayerToggled(layer);
    this.changed();
  }

  toggleBreakpoint(path) {
    if (!this.breakpoints.delete(path)) this.breakpoints.add(path);
    this.changed();
  }

  setBreakpointsActive(on) {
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

  onChange(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  changed() {
    if (this._scheduled) return;
    this._scheduled = true;
    queueMicrotask(() => {
      this._scheduled = false;
      for (const fn of this.listeners) fn();
    });
  }
}

export class Run {
  constructor(explorer, { config, label, parent, parentState, item }) {
    this.explorer = explorer;
    this.id = newId("run");
    this.config = config;
    this.label = label;
    this.parent = parent;
    this.parentState = parentState;
    this.item = item;
    this.children = [];
    this.stack = []; // entries root → leaf
    this.pending = []; // held proposals
    this.log = []; // { t, kind, text, proposal? }
    this.outputs = {}; // stateKey → { chips, at }
    this.visited = new Map(); // stateKey → count
    this.taken = new Map(); // "parentPath|from|event|to" → count
    this.lastTaken = undefined; // proposal
    this.status = "idle";
    this.debugging = false; // debug mode: this run holds every proposed event
    this.stepping = false; // a step asked for before anything was held: let the next event through
    this.done = new Promise((resolve) => (this._resolveDone = resolve));
  }

  get world() {
    return this.explorer.world;
  }

  get path() {
    return this.stack.map((e) => e.key);
  }

  get leaf() {
    return this.stack[this.stack.length - 1];
  }

  async start() {
    this.status = "running";
    this.fsm = new FsmProcess(this.config);
    this.fsm.onStateCreate((state) => {
      state.onEnter(() => this._enter(state));
      state.onExit(() => this._exit(state));
    });
    this.fsm.onStateError((state, error) =>
      this.note("error", `${state.key}: ${error?.message ?? error}`),
    );
    await this.fsm.dispatch("");
  }

  stop() {
    if (this.status !== "running") return;
    this.status = "stopped";
    this.pending = [];
    for (const child of this.children) child.stop();
    this.fsm?.shutdown();
  }

  stateLabel(key) {
    return stateLabelOf(this.config, key);
  }

  eventLabel(event) {
    return eventLabelOf(this.config, event);
  }

  note(kind, text, extra) {
    this.log.push({ t: Date.now(), kind, text, ...extra });
    this.explorer.changed();
  }

  _enter(state) {
    const path = [];
    for (let s = state; s; s = s.parent) path.unshift(s.key);
    const entry = {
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
    for (const layer of this.explorer.layers) if (layer.enabled) this._activate(entry, layer);
  }

  _exit(state) {
    const entry = this.stack.pop();
    if (!entry || entry.key !== state.key) return;
    entry.active = false;
    for (const layerId of [...entry.layers.keys()].reverse()) this._deactivate(entry, layerId);
    this.pending = this.pending.filter((p) => p.entry !== entry);
    if (this.stack.length === 0) {
      if (this.status === "running") this.status = "done";
      this.note("end", `${this.label} ended`);
      this._resolveDone(this);
    }
  }

  onLayerToggled(layer) {
    if (this.status !== "running") return;
    if (layer.enabled) for (const entry of this.stack) this._activate(entry, layer);
    else for (const entry of [...this.stack].reverse()) this._deactivate(entry, layer.id);
  }

  _activate(entry, layer) {
    const controller = new AbortController();
    const cleanups = [];
    const slot = { controller, cleanups };
    entry.layers.set(layer.id, slot);
    const scope = this._scope(entry, layer, controller.signal);
    for (const handler of layer.handlersFor(scope) ?? []) {
      let result;
      try {
        result = handler(scope);
      } catch (error) {
        this.note("error", `${layer.id}/${entry.key}: ${error.message}`);
        continue;
      }
      this._adopt(result, slot, entry, layer);
    }
  }

  _adopt(result, slot, entry, layer) {
    if (!result) return;
    if (typeof result === "function") slot.cleanups.push(result);
    else if (typeof result.then === "function")
      result.then(
        (r) =>
          slot.controller.signal.aborted
            ? typeof r === "function" && r()
            : this._adopt(r, slot, entry, layer),
        (error) =>
          error?.name !== "AbortError" &&
          this.note("error", `${layer.id}/${entry.key}: ${error.message}`),
      );
    else if (typeof result[Symbol.asyncIterator] === "function") {
      slot.cleanups.push(() => result.return?.());
      (async () => {
        try {
          for await (const value of result) {
            if (slot.controller.signal.aborted) break;
            const { event, facts } = typeof value === "string" ? { event: value } : value;
            this.propose(entry, event, facts, layer.id);
          }
        } catch (error) {
          if (error?.name !== "AbortError")
            this.note("error", `${layer.id}/${entry.key}: ${error.message}`);
        }
      })();
    }
  }

  _deactivate(entry, layerId) {
    const slot = entry.layers.get(layerId);
    if (!slot) return;
    entry.layers.delete(layerId);
    slot.controller.abort();
    for (const fn of slot.cleanups.reverse()) {
      try {
        fn();
      } catch (error) {
        this.note("error", `${layerId}/${entry.key} cleanup: ${error.message}`);
      }
    }
  }

  _scope(entry, layer, signal) {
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
      emit: (event, facts) => run.propose(entry, event, facts, layer.id),
      /** Post a signal to this state: { type, ...data }. Every handler of the state can receive it. */
      signal: (type, data = {}) => {
        if (!entry.active) return;
        const sig = { type, ...data, by: layer.id, at: Date.now() };
        entry.signals.push(sig);
        run.note(
          "signal",
          `${entry.key}: ${type}${data.name ? ` ${data.name}` : ""} (${layer.id})`,
          { signal: sig },
        );
        for (const fn of [...entry.listeners]) fn(sig);
      },
      /** Receive this state's signals, starting with those already posted. Returns the unsubscribe. */
      onSignal: (fn) => {
        entry.listeners.add(fn);
        for (const sig of [...entry.signals]) if (entry.listeners.has(fn)) fn(sig);
        return () => entry.listeners.delete(fn);
      },
      /** Record data the state produced: chips are drawn on its node, `data` in the inspector. */
      output: (chips, data) => {
        run.outputs[entry.key] = { chips, data, at: Date.now() };
        explorer.changed();
      },
      changed: () => explorer.changed(),
      /** Await `promise`, but reject with AbortError as soon as this state is left. */
      await: (promise) =>
        new Promise((resolve, reject) => {
          if (signal.aborted) return reject(abortError());
          signal.addEventListener("abort", () => reject(abortError()), { once: true });
          Promise.resolve(promise).then(resolve, reject);
        }),
      /** Start one sub-process per item and wait for all of them. Stopped if this state exits. */
      spawn: async (processKey, items, labelOf) => {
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
  candidates() {
    return this.stack.length ? availableTransitions(this.config, this.path) : [];
  }

  propose(entry, event, facts = {}, by = "user") {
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
    const proposal = { id: newId("p"), entry, event, facts, by, at: Date.now(), ...resolved };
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
  force(event) {
    const entry = this.leaf;
    const resolved = resolveChain(this.config, this.path, event);
    if (!entry || !resolved) return;
    this.commit({
      id: newId("p"),
      entry,
      event,
      facts: { "fired by": "debugger (forced)" },
      by: "debugger",
      at: Date.now(),
      ...resolved,
    });
  }

  commit(proposal) {
    this.stepping = false;
    this.pending = this.pending.filter((p) => p !== proposal);
    if (!proposal.entry.active) return this.explorer.changed();
    for (const step of proposal.chain) {
      const key = `${step.parentPath.join("/")}|${step.from}|${step.event}|${step.to}`;
      this.taken.set(key, (this.taken.get(key) ?? 0) + 1);
    }
    this.lastTaken = proposal;
    this.note(
      "event",
      `${this.eventLabel(proposal.event)}: ${this.stateLabel(proposal.from)} → ${this.stateLabel(proposal.to)}`,
      { proposal },
    );
    this.fsm.dispatch(proposal.event);
  }
}

function abortError() {
  const error = new Error("aborted");
  error.name = "AbortError";
  return error;
}
