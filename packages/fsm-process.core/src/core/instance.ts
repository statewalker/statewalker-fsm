// One instance: a process's chart running on @statewalker/fsm. Entering a state starts a visit:
// its handlers (every layer's export named after the state), then, for a leaf, its trigger. A
// visit runs detached from the machine, so a long handler never blocks a commit. Proposals go to
// the gate; the gate commits them here, one at a time, after the step checks.
import { FsmProcess, type FsmState, isStateTransitionEnabled, STATUS_LEAF } from "@statewalker/fsm";
import type { ChartEvent, DataSpecs, ProcessState } from "../definitions/index.ts";
import type {
  Child,
  Cleanup,
  Proposal,
  SharedData,
  StateContext,
  StateDataRecord,
  StateFiles,
  StateInfo,
  Trigger,
} from "./context.ts";
import type { Gate, PendingProposal } from "./gate.ts";
import { dataFolder } from "./layout.ts";
import type { Actor, LoadedProcess, RunFiles } from "./ports.ts";
import { openRequest, StateData } from "./state-data.ts";

/** The engine event a failed step check commits; a chart routes it like any event. */
export const FAILED = "failed";

/** The engine event a failed child sends to the state that spawned it. */
export const CHILD_FAILED = "childFailed";

export type StepCheck = "inputs" | "outputs" | "events" | "error" | "spawn" | "child" | "ask";

/** A visit of a state of an instance: what a child instance's parent is. */
export type VisitRef = { state: string; visit: number };

/** Why a spawn was refused: a failed step check of the spawning visit. */
export class SpawnError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SpawnError";
  }
}

/** A committed step, as the instance reports it to its run. */
export type CommittedStep = {
  event: string;
  /** The states the step entered, with the number of each one's new visit. */
  visits: Record<string, number>;
  facts?: Record<string, unknown>;
  source: "start" | "trigger" | "check" | "forced";
  from: string[];
  to: string[];
  actor?: Actor;
};

export type InstanceEnd = { status: "completed" | "failed"; event: string };

/**
 * An instance as a snapshot holds it: enough to rebuild it and continue. `machine` is the state
 * machine at rest: its last event and the active path (empty once it ended).
 */
export type InstanceState = {
  status: "running" | "completed" | "failed";
  machine: { event?: string; path: string[] };
  /** The number of visits of each state so far. */
  visits: Record<string, number>;
  variables: Record<string, unknown>;
  /** The state data of the active visits (absent when there is none). */
  stateData?: StateDataRecord[];
};

export type InstanceOptions = {
  run: string;
  /** The instance path: `root` for the root instance. */
  id: string;
  process: LoadedProcess;
  variables: Record<string, unknown>;
  /** The item of a child instance. */
  item?: unknown;
  files: RunFiles;
  /** The run's shared data, as this instance writes it. */
  shared: SharedData;
  gate: Gate;
  /** The layers whose handlers run, in order; all of the bundle's when absent. */
  layers?: string[];
  now(): number;
  log(state: string[], message: string, data?: Record<string, unknown>): void;
  /** Called for each commit, awaited before the next one. */
  onStep(step: CommittedStep): Promise<void>;
  onEnd(end: InstanceEnd): Promise<void>;
  /** Called after each write (`content`) or removal (`null`) of the instance's files. */
  onWrite(path: string, content: string | null): Promise<void>;
  /**
   * Spawns a child for a visit; `call` counts the visit's spawn calls from 0. Rejects with a
   * {@link SpawnError} when a step check fails.
   */
  spawn(
    visit: VisitRef,
    call: number,
    process: string,
    parameters: Record<string, unknown>,
    item: unknown,
  ): Promise<Child>;
  /** Called when a visit ends (its state exited). */
  onVisitEnd?(visit: VisitRef): void;
  /** Called (awaited) for each change of the state data. */
  onData?(
    change: "shown" | "opened" | "answered" | "ran",
    record: StateDataRecord,
    actor?: Actor,
    action?: string,
  ): Promise<void>;
  /** Called (awaited) when a record of the state data is removed (its visit ended). */
  onDataRemoved?(record: StateDataRecord): Promise<void>;
};

type Visit = {
  info: StateInfo;
  number: number;
  active: boolean;
  committed: boolean;
  controller: AbortController;
  cleanups: Cleanup[];
  /** The spawn calls made so far. */
  spawned: number;
  /** Declared outputs as they were on entry, to check they changed. */
  outputsOnEntry?: Promise<Map<string, string | undefined>>;
  /** The configs from the root down to this state. */
  chain: ProcessState[];
};

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function dataPath(path: string): string {
  if (!path || path.startsWith("/") || path.includes("\\") || path.split("/").includes("..")) {
    throw new Error(`"${path}" is not a path inside the instance's files`);
  }
  return path;
}

/**
 * The instance's own files: its data folder in the run store (see layout.ts). Each write and
 * removal is reported (awaited) once it is done.
 */
function instanceFiles(
  files: RunFiles,
  base: string,
  onWrite: (path: string, content: string | null) => Promise<void>,
): StateFiles {
  const full = (path: string) => `${base}/${dataPath(path)}`;
  return {
    async read(path) {
      const target = full(path);
      if (!(await files.exists(target))) return undefined;
      let text = "";
      for await (const bytes of files.read(target)) text += decoder.decode(bytes, { stream: true });
      return text + decoder.decode();
    },
    async write(path, content) {
      await files.write(full(path), [encoder.encode(content)]);
      await onWrite(path, content);
    },
    exists: (path) => files.exists(full(path)),
    async remove(path) {
      const removed = await files.remove(full(path));
      if (removed) await onWrite(path, null);
      return removed;
    },
  };
}

/** The state `key` resolves to from `chain`: the nearest definition, as @statewalker/fsm does. */
function resolveState(chain: ProcessState[], key: string): ProcessState {
  for (let i = chain.length - 1; i >= 0; i--) {
    const found = chain[i].states?.find((s) => s.key === key);
    if (found) return found;
  }
  return { key };
}

const isLeaf = (config: ProcessState) => !config.states?.length && !config.transitions?.length;

function toProposal(value: string | Proposal): Proposal {
  return typeof value === "string" ? { event: value } : value;
}

function isIterable(value: unknown): value is AsyncIterable<unknown> | Iterable<unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    (Symbol.asyncIterator in value || Symbol.iterator in value)
  );
}

export class Instance {
  readonly id: string;
  private readonly options: InstanceOptions;
  private readonly fsm: FsmProcess;
  private readonly files: StateFiles;
  /** The state data of the active visits. */
  readonly data: StateData;
  private readonly chains = new WeakMap<FsmState, ProcessState[]>();
  private readonly visits = new Map<FsmState, Visit>();
  private readonly counts = new Map<string, number>();
  private ended = false;
  private endStatus: InstanceEnd["status"] | undefined;
  /** The states entered by the dispatch in progress. */
  private entering: { visits: Record<string, number>; started: Visit[] } | undefined;

  constructor(options: InstanceOptions) {
    this.options = options;
    this.id = options.id;
    this.files = instanceFiles(options.files, dataFolder(options.run, options.id), options.onWrite);
    this.data = new StateData({
      now: () => options.now(),
      onChange: async (change, record, actor, action) => {
        await options.onData?.(change, record, actor, action);
      },
      onRemoved: async (record) => {
        await options.onDataRemoved?.(record);
      },
    });
    const chart = options.process.bundle.chart;
    this.fsm = new FsmProcess(chart);
    this.fsm.onStateCreate((state) => {
      const parentChain = state.parent ? this.chains.get(state.parent) : undefined;
      const config = parentChain ? resolveState(parentChain, state.key) : chart;
      const chain = [...(parentChain ?? []), config];
      this.chains.set(state, chain);
      state.onEnter(() => this.enter(state, chain));
      state.onExit(() => this.exit(state));
    });
  }

  get isEnded(): boolean {
    return this.ended;
  }

  /** The keys of the active states, from the root down; empty once the instance ended. */
  activePath(): string[] {
    const path: string[] = [];
    for (let s: FsmState | undefined = this.fsm.state; s; s = s.parent) path.unshift(s.key);
    return path;
  }

  /**
   * Enters the chart's initial states. `onStarted` gets the states entered and their visits; the
   * visits start once it resolves (so their writes and proposals come after it is recorded).
   */
  async start(onStarted: (visits: Record<string, number>) => Promise<void>): Promise<void> {
    const { alive, visits, started } = await this.dispatch("");
    await onStarted(visits);
    this.run(started);
    if (!alive) await this.end("");
  }

  /** Dispatches `event`; the visits it entered are returned, not started. */
  private async dispatch(event: string) {
    const visits: Record<string, number> = {};
    const started: Visit[] = [];
    this.entering = { visits, started };
    try {
      const alive = await this.fsm.dispatch(event);
      await this.fsm.whenIdle();
      return { alive, visits, started };
    } finally {
      this.entering = undefined;
    }
  }

  /** Starts the visits of a dispatch, detached: the machine rests on the leaf while they work. */
  private run(visits: Visit[]) {
    for (const visit of visits) void this.runVisit(visit);
  }

  /** The instance as a snapshot holds it. */
  state(): InstanceState {
    const stateData = this.data.records();
    return {
      status: this.endStatus ?? "running",
      machine: {
        ...(this.fsm.event !== undefined ? { event: this.fsm.event } : {}),
        path: this.activePath(),
      },
      visits: Object.fromEntries(this.counts),
      variables: structuredClone(this.options.variables),
      ...(stateData.length ? { stateData } : {}),
    };
  }

  /**
   * Rebuilds the instance from a snapshot and restarts the visits of its active states: their
   * handlers and the leaf's trigger run again, as the same visits (their numbers do not change).
   */
  async resume(state: InstanceState): Promise<void> {
    if (state.status !== "running" || !state.machine.path.length) {
      throw new Error(`instance ${this.id} has ended: it cannot be resumed`);
    }
    for (const [key, count] of Object.entries(state.visits)) this.counts.set(key, count);
    this.data.restore(state.stateData ?? []);
    // Restored states are created (onStateCreate) but not entered: their visits start below.
    await this.fsm.restore({
      // At rest, a running machine always stands on a leaf.
      status: STATUS_LEAF,
      ...(state.machine.event !== undefined ? { event: state.machine.event } : {}),
      stack: state.machine.path.map((key) => ({ key, data: {} })),
    });
    const states: FsmState[] = [];
    for (let s: FsmState | undefined = this.fsm.state; s; s = s.parent) states.unshift(s);
    this.run(
      states.map((fsmState) => {
        const chain = this.chains.get(fsmState) as ProcessState[];
        const info = this.stateInfo(fsmState, chain);
        return this.newVisit(fsmState, chain, info, this.counts.get(info.key) ?? 1);
      }),
    );
  }

  /** Whether a pending proposal may still commit: its visit is the active one and uncommitted. */
  isLive(pending: PendingProposal): boolean {
    if (this.ended) return false;
    const visit = pending.visit as Visit | undefined;
    return !visit || (visit.active && !visit.committed);
  }

  /** Commits a proposal through the step checks; called by the gate, one at a time. */
  async commit(pending: PendingProposal): Promise<boolean> {
    await this.fsm.whenIdle();
    if (!this.isLive(pending)) return false;
    const visit = pending.visit as Visit | undefined;
    let { event, facts } = pending;
    let source = pending.source;
    if (
      source === "check" &&
      event === CHILD_FAILED &&
      !isStateTransitionEnabled(this.fsm, event)
    ) {
      // Unrouted, a child's failure is the parent's failure.
      event = FAILED;
    }
    if (source === "trigger" && visit && event !== FAILED) {
      const problem = this.checkEvent(visit, event) ?? (await this.checkOutputs(visit));
      if (problem) {
        facts = { ...problem, proposed: event };
        event = FAILED;
        source = "check";
      }
    }
    if (visit) visit.committed = true;
    const from = this.activePath();
    const { alive, visits, started } = await this.dispatch(event);
    await this.options.onStep({
      event,
      visits,
      ...(facts ? { facts } : {}),
      source,
      from,
      to: this.activePath(),
      ...(pending.actor ? { actor: pending.actor } : {}),
    });
    this.run(started);
    if (!alive) await this.end(event);
    return true;
  }

  private async end(event: string) {
    if (this.ended) return;
    this.ended = true;
    this.endStatus = event === FAILED ? "failed" : "completed";
    await this.options.onEnd({ status: event === FAILED ? "failed" : "completed", event });
  }

  private stateInfo(state: FsmState, chain: ProcessState[]): StateInfo {
    const config = chain[chain.length - 1];
    return {
      key: state.key,
      path: chain.map((c) => c.key),
      ...(config.description ? { description: config.description } : {}),
      ...(config.outcome ? { outcome: config.outcome } : {}),
      ...(config.inputs ? { inputs: config.inputs } : {}),
      ...(config.outputs ? { outputs: config.outputs } : {}),
      events: (config.events ?? {}) as Record<string, ChartEvent>,
      isLeaf: isLeaf(config),
    };
  }

  private enter(state: FsmState, chain: ProcessState[]) {
    const info = this.stateInfo(state, chain);
    const number = (this.counts.get(info.key) ?? 0) + 1;
    this.counts.set(info.key, number);
    const visit = this.newVisit(state, chain, info, number);
    if (this.entering) {
      this.entering.visits[info.key] = number;
      this.entering.started.push(visit);
    } else {
      this.run([visit]);
    }
  }

  private newVisit(state: FsmState, chain: ProcessState[], info: StateInfo, number: number) {
    const visit: Visit = {
      info,
      number,
      active: true,
      committed: false,
      controller: new AbortController(),
      cleanups: [],
      spawned: 0,
      chain,
    };
    this.visits.set(state, visit);
    return visit;
  }

  private async exit(state: FsmState) {
    const visit = this.visits.get(state);
    if (!visit) return;
    this.visits.delete(state);
    visit.active = false;
    visit.controller.abort();
    this.options.onVisitEnd?.({ state: visit.info.key, visit: visit.number });
    await this.data.end(visit.info.key, visit.number);
    for (const cleanup of visit.cleanups.reverse()) {
      try {
        await cleanup();
      } catch (error) {
        this.options.log(visit.info.path, "a cleanup failed", { error: String(error) });
      }
    }
  }

  private context(visit: Visit): StateContext {
    return {
      state: visit.info,
      visit: visit.number,
      files: this.files,
      variables: this.options.variables,
      item: this.options.item,
      shared: this.options.shared,
      signal: visit.controller.signal,
      spawn: async (process, parameters = {}, item = undefined) => {
        const ref = { state: visit.info.key, visit: visit.number };
        try {
          return await this.options.spawn(ref, visit.spawned++, process, parameters, item);
        } catch (error) {
          if (error instanceof SpawnError) this.fail(visit, "spawn", error.message);
          throw error;
        }
      },
      propose: (proposal) => this.propose(visit, toProposal(proposal), "trigger"),
      show: (key, content) => {
        if (!visit.active) return;
        void this.data.show(visit.info.key, visit.number, key, content).catch((error) => {
          this.options.log(visit.info.path, "show failed", { error: String(error) });
        });
      },
      ask: async (id, overrides) => {
        const config = visit.chain[visit.chain.length - 1];
        const spec = config.asks?.[id];
        if (!spec) {
          const message = `${visit.info.key} asks "${id}", which it does not declare in its asks`;
          this.fail(visit, "ask", message);
          throw new Error(message);
        }
        if (!visit.active) throw new Error(`${visit.info.key} exited`);
        return this.data.ask(visit.info.key, visit.number, () => openRequest(id, spec, overrides));
      },
      action: async (name, options = {}) => {
        if (!visit.active) throw new Error(`${visit.info.key} exited`);
        const label = options.label ?? name;
        return this.data.action(visit.info.key, visit.number, name, label, options.on ?? "actions");
      },
      log: (message, data) => this.options.log(visit.info.path, message, data),
      now: () => this.options.now(),
    };
  }

  /**
   * A child of `ref` failed: `childFailed` is proposed in that visit, if it is still active, and
   * committed as `failed` when the chart does not route it.
   */
  childFailed(ref: VisitRef, facts: Record<string, unknown>) {
    for (const visit of this.visits.values()) {
      if (visit.info.key === ref.state && visit.number === ref.visit && visit.active) {
        this.propose(visit, { event: CHILD_FAILED, facts: { check: "child", ...facts } }, "check");
      }
    }
  }

  private propose(visit: Visit, proposal: Proposal, source: "trigger" | "check") {
    this.options.gate.propose(this, {
      event: proposal.event,
      ...(proposal.facts ? { facts: proposal.facts } : {}),
      source,
      visit,
    });
  }

  private fail(visit: Visit, check: StepCheck, message: string) {
    if (visit.active) this.propose(visit, { event: FAILED, facts: { check, message } }, "check");
  }

  private async runVisit(visit: Visit) {
    const ctx = this.context(visit);
    if (visit.info.isLeaf) {
      const missing = await this.missingInputs(visit.info.inputs);
      if (missing.length) {
        return this.fail(visit, "inputs", `missing required inputs: ${missing.join(", ")}`);
      }
      visit.outputsOnEntry = this.readOutputs(visit.info.outputs);
      await visit.outputsOnEntry;
    }
    const { handlers, triggers } = this.options.process.module;
    const layers = this.options.layers ?? Object.keys(handlers);
    try {
      for (const layer of layers) {
        if (!visit.active) return;
        const handler = handlers[layer]?.[visit.info.key];
        if (!handler) continue;
        const cleanup = await handler(ctx);
        if (typeof cleanup === "function") {
          if (visit.active) visit.cleanups.push(cleanup);
          else await cleanup();
        }
      }
    } catch (error) {
      return this.fail(visit, "error", `a handler failed: ${(error as Error)?.message ?? error}`);
    }
    if (!visit.info.isLeaf || !visit.active) return;
    const trigger = triggers[visit.info.key] as Trigger | undefined;
    if (!trigger) return;
    try {
      const result = trigger(ctx);
      if (isIterable(result)) {
        for await (const value of result as AsyncIterable<string | Proposal>) {
          if (!visit.active) break;
          this.propose(visit, toProposal(value), "trigger");
        }
      } else {
        const value = await result;
        if (value && visit.active) this.propose(visit, toProposal(value), "trigger");
      }
    } catch (error) {
      if (visit.active) {
        this.fail(visit, "error", `the trigger failed: ${(error as Error)?.message ?? error}`);
      }
    }
  }

  private async missingInputs(inputs: DataSpecs | undefined): Promise<string[]> {
    const missing: string[] = [];
    for (const f of inputs?.files ?? []) {
      if (f.required && !(await this.files.exists(f.path))) missing.push(f.path);
    }
    for (const v of inputs?.variables ?? []) {
      if (v.required && this.options.variables[v.name] === undefined) missing.push(v.name);
    }
    return missing;
  }

  /** The current value of each declared output: file text, or a variable's JSON. */
  private async readOutputs(outputs: DataSpecs | undefined) {
    const values = new Map<string, string | undefined>();
    for (const f of outputs?.files ?? []) {
      if (f.required === false) continue;
      values.set(`file:${f.path}`, await this.files.read(f.path));
    }
    for (const v of outputs?.variables ?? []) {
      if (v.required === false) continue;
      const value = this.options.variables[v.name];
      values.set(`variable:${v.name}`, value === undefined ? undefined : JSON.stringify(value));
    }
    return values;
  }

  /** A failed check when `event` is not declared on the path or leads nowhere. */
  private checkEvent(visit: Visit, event: string) {
    const declared = visit.chain.some((c) => c.events && event in c.events);
    if (!declared) {
      return {
        check: "events" as StepCheck,
        message: `"${event}" is not declared by ${visit.info.key} or its ancestors`,
      };
    }
    if (!isStateTransitionEnabled(this.fsm, event)) {
      return {
        check: "events" as StepCheck,
        message: `no transition takes "${event}" from ${visit.info.key}`,
      };
    }
    return undefined;
  }

  /** A failed check when a declared output did not change during the visit. */
  private async checkOutputs(visit: Visit) {
    if (!visit.outputsOnEntry) return undefined;
    const before = await visit.outputsOnEntry;
    const after = await this.readOutputs(visit.info.outputs);
    const unchanged = [...before.keys()].filter((k) => before.get(k) === after.get(k));
    if (!unchanged.length) return undefined;
    return {
      check: "outputs" as StepCheck,
      message: `declared outputs did not change: ${unchanged.map((k) => k.replace(/^\w+:/, "")).join(", ")}`,
    };
  }
}
