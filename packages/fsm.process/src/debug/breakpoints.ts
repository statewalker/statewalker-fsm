// Breakpoints: where Run control stops a live run. Five kinds, after JDWP's event requests narrowed
// by filters: entering a state, an event, a spawn, a change of a data key (a variable, or a file
// of the instance's data), and a failed step check. Each may be scoped by process name and carry
// a CEL-subset condition and a hit condition (DAP's `condition` and `hitCondition`). An event
// breakpoint stops before the event commits (its proposal waits); the others stop right after
// the step, write or spawn they watch.
import type {
  Engine,
  EngineEvents,
  InstanceSnapshot,
  PendingProposal,
  RunHandle,
} from "../core/index.ts";
import { type CelProgram, compileCel } from "./cel.ts";
import type { Stop } from "./run-control.ts";

export type BreakpointKind = "state" | "event" | "spawn" | "data" | "check";

export type Breakpoint = {
  /** Unique among the run's breakpoints; given one when absent. */
  id?: string;
  kind: BreakpointKind;
  /** Only in instances of this process (by name); every instance when absent. */
  process?: string;
  /** `state`: the state entered (its key). */
  state?: string;
  /** `event`: the event proposed. */
  event?: string;
  /** `spawn`: only spawns of this child process (by name). */
  child?: string;
  /** `data`: the variable, or the path of a file of the instance's data. */
  key?: string;
  /** `check`: only failures of this step check (`inputs`, `outputs`, `events`, …). */
  check?: string;
  /**
   * A CEL-subset condition over `instance`, `process`, `state`, `path`, `event`, `facts`,
   * `source`, `variables`, and per kind `child`, `key`, `value`, `check`.
   */
  condition?: string;
  /** Stops on the hits it matches: `3` or `>= 3`, `> 3`, `== 3`, `% 3` (every third). */
  hitCondition?: string;
  /** False keeps it without stopping. */
  enabled?: boolean;
};

export type BreakpointState = Breakpoint & {
  id: string;
  /** How many times it matched (kind, scope and condition), stopping or not. */
  hits: number;
  /** Its condition's last evaluation error, if any (it then did not match). */
  error?: string;
};

/** A breakpoint that cannot be set. */
export class BreakpointError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BreakpointError";
  }
}

const REQUIRED: Partial<Record<BreakpointKind, keyof Breakpoint>> = {
  state: "state",
  event: "event",
  data: "key",
};
/** The field each kind filters its occurrences on. */
const FILTER = {
  state: "state",
  event: "event",
  spawn: "child",
  data: "key",
  check: "check",
} as const satisfies Record<BreakpointKind, keyof Breakpoint>;
const KINDS: BreakpointKind[] = ["state", "event", "spawn", "data", "check"];

function hitTest(hitCondition: string | undefined): (hits: number) => boolean {
  if (hitCondition === undefined) return () => true;
  const m = /^\s*(==|>=|>|%)?\s*(\d+)\s*$/.exec(hitCondition);
  if (!m)
    throw new BreakpointError(`hit condition "${hitCondition}": use n, == n, >= n, > n or % n`);
  const n = Number(m[2]);
  switch (m[1] ?? ">=") {
    case "==":
      return (hits) => hits === n;
    case ">":
      return (hits) => hits > n;
    case "%":
      return (hits) => n > 0 && hits % n === 0;
    default:
      return (hits) => hits >= n;
  }
}

/** The fields that decide what a breakpoint matches and when it stops: not `enabled`. */
const IDENTITY = [
  "kind",
  "process",
  "state",
  "event",
  "child",
  "key",
  "check",
  "condition",
  "hitCondition",
] as const satisfies ReadonlyArray<keyof Breakpoint>;

/** Whether a breakpoint given again is the one set before (its hits then carry over). */
function sameBreakpoint(before: Breakpoint, given: Breakpoint): boolean {
  return IDENTITY.every((field) => before[field] === given[field]);
}

type Armed = { state: BreakpointState; condition?: CelProgram; hitOk(hits: number): boolean };

/** What a breakpoint is tested against. */
type Occurrence = {
  kind: BreakpointKind;
  instance: string;
  /** The value its kind filters on: the state, event, child, key or check. */
  subject: string;
  context: Record<string, unknown>;
};

export class RunBreakpoints {
  private armed: Armed[] = [];
  private seq = 0;
  private readonly offs: Array<() => void> = [];
  /** The variables of each instance at its last step or write: data breakpoints diff them. */
  private readonly variables = new Map<string, Record<string, unknown>>();

  constructor(
    private readonly handle: RunHandle,
    bus: Engine["bus"],
    private readonly stop: (stop: Omit<Stop, "at">) => void,
    private readonly changed: () => void,
  ) {
    const run = handle.id;
    const mine =
      <T extends { run: string }>(fn: (e: T) => void) =>
      (e: T) => {
        if (e.run === run && this.armed.length) fn(e);
      };
    this.offs.push(
      bus.on(
        "step",
        mine((e) => this.onStep(e)),
      ),
      bus.on(
        "data.written",
        mine((e) => this.onWrite(e)),
      ),
      bus.on(
        "instance.started",
        mine((e) => this.onStarted(e)),
      ),
    );
  }

  list(): BreakpointState[] {
    return this.armed.map((a) => ({ ...a.state }));
  }

  /**
   * Replaces every breakpoint (as DAP's setBreakpoints does). Throws, setting nothing, on a bad one.
   * A breakpoint given again with its id, kind, scope, filter, condition and hit condition
   * unchanged keeps its hits and its condition's last error (enabling or disabling it too): a
   * debugger resending the whole list, or editing another debugger's breakpoints beside it, does
   * not count their hits again (statewalker-fsm#352).
   */
  set(breakpoints: Breakpoint[]): BreakpointState[] {
    const before = new Map(this.armed.map((a) => [a.state.id, a.state]));
    const armed: Armed[] = breakpoints.map((given) => {
      if (!KINDS.includes(given?.kind)) {
        throw new BreakpointError(`kind ${JSON.stringify(given?.kind)}: use ${KINDS.join(", ")}`);
      }
      const required = REQUIRED[given.kind];
      if (required && typeof given[required] !== "string") {
        throw new BreakpointError(`a ${given.kind} breakpoint needs "${required}"`);
      }
      const condition = given.condition !== undefined ? compileCel(given.condition) : undefined;
      const hitOk = hitTest(given.hitCondition);
      const id = given.id ?? `bp${++this.seq}`;
      const kept = before.get(id);
      const same = kept !== undefined && sameBreakpoint(kept, given);
      return {
        state: {
          ...structuredClone(given),
          id,
          hits: same ? kept.hits : 0,
          ...(same && kept.error !== undefined ? { error: kept.error } : {}),
        },
        ...(condition ? { condition } : {}),
        hitOk,
      };
    });
    const ids = armed.map((a) => a.state.id);
    if (new Set(ids).size !== ids.length) throw new BreakpointError("breakpoint ids must differ");
    this.armed = armed;
    this.variables.clear();
    for (const s of this.handle.snapshot())
      this.variables.set(s.instance, structuredClone(s.variables));
    return this.list();
  }

  /**
   * Sets breakpoints as they were stored, with their hits and last errors; new ids given later
   * never take one of theirs.
   */
  restore(states: BreakpointState[]): BreakpointState[] {
    this.set(states.map(({ hits: _, error: __, ...breakpoint }) => breakpoint));
    this.armed.forEach((a, i) => {
      a.state.hits = states[i].hits;
      if (states[i].error !== undefined) a.state.error = states[i].error;
    });
    for (const { id } of states) {
      const n = /^bp(\d+)$/.exec(id)?.[1];
      if (n !== undefined) this.seq = Math.max(this.seq, Number(n));
    }
    return this.list();
  }

  /** Before a proposal commits: an event breakpoint it hits, as a stop. */
  checkProposal(
    instance: string,
    proposal: PendingProposal,
  ): Omit<Stop, "at" | "instance"> | undefined {
    if (!this.armed.some((a) => a.state.kind === "event")) return undefined;
    const snapshot = this.instanceOf(instance);
    const hit = this.hit({
      kind: "event",
      instance,
      subject: proposal.event,
      context: {
        ...this.base(snapshot, instance),
        event: proposal.event,
        facts: proposal.facts ?? {},
        source: proposal.source,
      },
    });
    return (
      hit && {
        reason: "breakpoint",
        breakpoint: hit.id,
        event: proposal.event,
        description: `${instance}: ${proposal.event}`,
      }
    );
  }

  close(): void {
    for (const off of this.offs.splice(0)) off();
  }

  private instanceOf(instance: string): InstanceSnapshot | undefined {
    return this.handle.snapshot().find((s) => s.instance === instance);
  }

  private base(snapshot: InstanceSnapshot | undefined, instance: string) {
    const path = snapshot?.machine.path ?? [];
    return {
      instance,
      process: snapshot?.process ?? "",
      path,
      state: path[path.length - 1] ?? "",
      variables: snapshot?.variables ?? {},
    };
  }

  /** Counts the hits of an occurrence; resolves the breakpoint that stops, if one does. */
  private hit(occurrence: Occurrence): BreakpointState | undefined {
    let stopping: BreakpointState | undefined;
    for (const a of this.armed) {
      const bp = a.state;
      if (bp.kind !== occurrence.kind || bp.enabled === false) continue;
      if (bp.process !== undefined && bp.process !== occurrence.context.process) continue;
      const filter = bp[FILTER[bp.kind]];
      if (filter !== undefined && filter !== occurrence.subject) continue;
      if (a.condition) {
        try {
          if (a.condition(occurrence.context) !== true) continue;
          delete bp.error;
        } catch (error) {
          bp.error = String((error as Error).message ?? error);
          continue;
        }
      }
      bp.hits++;
      if (!stopping && a.hitOk(bp.hits)) stopping = bp;
    }
    this.changed();
    return stopping;
  }

  private after(occurrence: Occurrence, description: string) {
    const hit = this.hit(occurrence);
    if (hit) {
      this.stop({
        reason: "breakpoint",
        breakpoint: hit.id,
        instance: occurrence.instance,
        description,
      });
    }
  }

  private dataChanges(instance: string, snapshot: InstanceSnapshot | undefined) {
    const before = this.variables.get(instance) ?? {};
    const after = snapshot?.variables ?? {};
    this.variables.set(instance, structuredClone(after));
    const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
    const changed: string[] = [];
    for (const key of keys) {
      if (JSON.stringify(before[key]) !== JSON.stringify(after[key])) changed.push(key);
    }
    return changed;
  }

  private onStep(e: EngineEvents["step"]) {
    const snapshot = this.instanceOf(e.instance);
    const base = this.base(snapshot, e.instance);
    const context = { ...base, event: e.event, facts: e.facts ?? {}, source: e.source };
    for (const state of Object.keys(e.visits)) {
      this.after(
        { kind: "state", instance: e.instance, subject: state, context: { ...context, state } },
        `${e.instance} entered ${state}`,
      );
    }
    const check = e.source === "check" ? (e.facts?.check as string | undefined) : undefined;
    if (check !== undefined) {
      this.after(
        { kind: "check", instance: e.instance, subject: check, context: { ...context, check } },
        `${e.instance}: the ${check} check failed`,
      );
    }
    for (const key of this.dataChanges(e.instance, snapshot)) {
      const value = base.variables[key];
      this.after(
        { kind: "data", instance: e.instance, subject: key, context: { ...context, key, value } },
        `${e.instance}: ${key} changed`,
      );
    }
  }

  private onWrite(e: EngineEvents["data.written"]) {
    if (e.shared) return;
    const snapshot = this.instanceOf(e.instance);
    const context = { ...this.base(snapshot, e.instance), key: e.path, value: e.content };
    this.after(
      { kind: "data", instance: e.instance, subject: e.path, context },
      `${e.instance}: ${e.path} written`,
    );
  }

  private onStarted(e: EngineEvents["instance.started"]) {
    this.variables.set(e.instance, structuredClone(e.variables));
    if (!e.parent) return;
    const parent = this.instanceOf(e.parent.instance);
    const context = {
      ...this.base(parent, e.parent.instance),
      state: e.parent.state,
      child: e.process,
      variables: parent?.variables ?? {},
    };
    this.after(
      { kind: "spawn", instance: e.parent.instance, subject: e.process, context },
      `${e.parent.instance} spawned ${e.process} (${e.instance})`,
    );
  }
}
