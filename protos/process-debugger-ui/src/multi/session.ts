// PROTOTYPE debug session over a multi-process run (variant F). Position -1 = not started. The
// focused instance is the one picked in the track tree, else the one the current step moved: the
// State view, scope and watches show it. Into = the next event of any process; over = the next
// event of the focused process (its children's events are stepped over); out = until the focused
// process leaves its parent state, or finishes.
//
// A run may be live: an execution still growing (see live/execution.ts). Its driver is the engine.
// At the live edge Continue resumes the engine, Pause holds it, and a step lets one event through;
// behind the edge every command moves through what is already recorded. While following, the
// position stays on the newest step, and a breakpoint the new step hits pauses the engine there.

import { useSyncExternalStore } from "react";
import { evaluate } from "@/debugger/session";
import type { Data } from "@/process/model";
import type { Instance, MStep, Run, Snapshot } from "./model";

export type MBreakpointKind = "state" | "event" | "spawn";

export interface MBreakpoint {
  id: string;
  kind: MBreakpointKind;
  /** the process definition */
  def: string;
  /** state key, event name; for "spawn", the child process definition */
  target: string;
  condition: string;
  enabled: boolean;
}

/** What the session needs of a live execution. */
export interface LiveDriver {
  readonly run: Run;
  readonly paused: boolean;
  readonly ended: boolean;
  pause(): void;
  resume(): void;
  stepOne(): void;
  onUpdate(fn: () => void): () => void;
}

export interface MState {
  /** every run the session can show: recordings, descriptions, executions, loaded logs */
  runs: Run[];
  run: Run;
  /** the position moves to every new step of a live run */
  following: boolean;
  cursor: number;
  running: boolean;
  stopReason: string;
  breakpoints: MBreakpoint[];
  watches: string[];
  /** picked in the track tree; undefined = follow execution */
  pinned?: string;
  /** a state picked on the chart */
  /** a state picked under the pinned instance: a path through its expanded definition (it may
   * pass a spawning state into the processes spawned there); undefined = the process itself */
  selectedPath?: string[];
}

export type MStepMode = "into" | "over" | "out";

/** Where a step command lands for instance `focus`, ignoring breakpoints. */
export function mStepTarget(run: Run, cursor: number, focus: string, mode: MStepMode): number {
  const last = run.steps.length - 1;
  const path = (cursor < 0 ? run.initial : run.snapshots[cursor]).paths[focus] ?? [];
  const depth = path.length;
  if (mode === "into" || depth === 0) return Math.min(cursor + 1, last);
  for (let i = cursor + 1; i <= last; i++) {
    const s = run.steps[i];
    if (s.instance !== focus) continue;
    if (s.to.length === 0) return i; // the instance finished
    if (mode === "over") return i; // its next event: the children's events are stepped over
    if (mode === "out" && depth > 1 && s.exited.includes(path[depth - 2])) return i; // left the parent state
  }
  return Math.min(cursor + 1, last);
}

export function mBreakpointHits(run: Run, step: MStep, bp: MBreakpoint, data: Data): boolean {
  if (!bp.enabled) return false;
  const def = run.instances[step.instance].def;
  let hit = false;
  if (bp.kind === "spawn") hit = step.spawned.some((id) => run.instances[id].def === bp.target);
  else if (def !== bp.def) return false;
  else hit = bp.kind === "event" ? step.event === bp.target : step.entered.includes(bp.target);
  if (!hit || !bp.condition.trim()) return hit;
  try {
    return Boolean(evaluate(bp.condition, data));
  } catch {
    return true;
  }
}

let ids = 0;

export class MultiSession {
  private listeners = new Set<() => void>();
  private timer: ReturnType<typeof setInterval> | undefined;
  state: MState;

  private drivers = new Map<string, LiveDriver>();

  constructor(
    runs: Run[],
    readonly tickMs = 300,
  ) {
    this.state = {
      runs,
      following: false,
      run: runs[0],
      cursor: -1,
      running: false,
      stopReason: "not started",
      breakpoints: [],
      watches: ["status", "sections", "passages"],
    };
  }

  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  };
  getState = () => this.state;
  private set(patch: Partial<MState>) {
    this.state = { ...this.state, ...patch };
    for (const fn of this.listeners) fn();
  }

  // ── derived ──
  get run() {
    return this.state.run;
  }
  /** the live execution of the shown run, while it runs */
  get live(): LiveDriver | undefined {
    const d = this.drivers.get(this.run.id);
    return d && !d.ended ? d : undefined;
  }
  driverOf(id: string) {
    return this.drivers.get(id);
  }
  private atEdge() {
    return this.state.cursor === this.run.steps.length - 1;
  }
  snapshot(i = this.state.cursor): Snapshot {
    return i < 0 ? this.run.initial : this.run.snapshots[i];
  }
  /** the instance the bottom panels show */
  focus(): string {
    const { pinned, cursor } = this.state;
    return pinned ?? (cursor < 0 ? this.run.root : this.run.steps[cursor].instance);
  }
  alive(inst: Instance, i = this.state.cursor) {
    return inst.spawnedAt <= i || (i < 0 && inst.id === this.run.root);
  }
  hitAt(i: number) {
    const step = this.run.steps[i];
    const data = this.run.snapshots[i].data[step.instance];
    return this.state.breakpoints.find((bp) => mBreakpointHits(this.run, step, bp, data));
  }
  watchValue(expr: string): { value?: unknown; error?: string } {
    try {
      return { value: evaluate(expr, this.snapshot().data[this.focus()] ?? {}) };
    } catch (e) {
      return { error: (e as Error).message };
    }
  }

  // ── execution ──
  private moveTo(target: number, reason: string) {
    const { cursor } = this.state;
    const dir = Math.sign(target - cursor);
    for (let i = cursor + dir; dir !== 0 && i !== target + dir; i += dir) {
      if (i < 0) break;
      const bp = this.hitAt(i);
      if (bp && i !== target)
        return this.set({ cursor: i, stopReason: `breakpoint: ${bp.kind} ${bp.target}` });
    }
    const bp = target >= 0 ? this.hitAt(target) : undefined;
    this.set({
      cursor: target,
      stopReason: bp
        ? `breakpoint: ${bp.kind} ${bp.target}`
        : target === this.run.steps.length - 1
          ? "end"
          : reason,
    });
  }
  step = (mode: MStepMode) => {
    const live = this.live;
    if (live && this.atEdge()) {
      live.pause();
      live.stepOne();
      return this.set({ following: true, running: false, stopReason: `step ${mode}` });
    }
    this.pause();
    this.set({ following: false });
    this.moveTo(mStepTarget(this.run, this.state.cursor, this.focus(), mode), `step ${mode}`);
  };
  stepInto = () => this.step("into");
  stepOver = () => this.step("over");
  stepOut = () => this.step("out");
  stepBack = () => {
    this.pause();
    this.set({
      following: false,
      cursor: Math.max(-1, this.state.cursor - 1),
      stopReason: "step back",
    });
  };
  jumpTo = (i: number) => {
    this.pause();
    this.set({
      following: false,
      cursor: Math.max(-1, Math.min(i, this.run.steps.length - 1)),
      stopReason: "jump",
    });
  };
  restart = () => {
    this.pause();
    this.set({ following: false, cursor: -1, stopReason: "not started", pinned: undefined });
  };
  continue = () => {
    const live = this.live;
    if (live) {
      live.resume();
      return this.set({
        following: true,
        running: true,
        cursor: this.run.steps.length - 1,
        stopReason: "running",
      });
    }
    if (this.state.running || this.state.cursor === this.run.steps.length - 1) return;
    this.set({ running: true, stopReason: "running" });
    this.timer = setInterval(() => {
      const i = this.state.cursor + 1;
      const bp = this.hitAt(i);
      this.set({ cursor: i });
      if (bp || i === this.run.steps.length - 1)
        this.stop(bp ? `breakpoint: ${bp.kind} ${bp.target}` : "end");
    }, this.tickMs);
  };
  pause = () => {
    const live = this.live;
    if (live && !live.paused) {
      live.pause();
      return this.set({ running: false, stopReason: "pause" });
    }
    if (this.state.running) this.stop("pause");
  };
  private stop(reason: string) {
    clearInterval(this.timer);
    this.set({ running: false, stopReason: reason });
  }
  setRun = (id: string) => {
    if (this.state.running && !this.live) this.stop("pause");
    const run = this.state.runs.find((r) => r.id === id) ?? this.state.runs[0];
    const live = this.drivers.get(run.id);
    const following = Boolean(live && !live.ended);
    this.set({
      run,
      following,
      running: Boolean(following && live && !live.paused),
      cursor: following ? run.steps.length - 1 : -1,
      stopReason: following ? (live?.paused ? "held" : "running") : "not started",
      pinned: undefined,
      selectedPath: undefined,
    });
  };
  /** Add a run (a loaded log) and show it. */
  addRun = (run: Run) => {
    this.set({ runs: [...this.state.runs.filter((r) => r.id !== run.id), run] });
    this.setRun(run.id);
  };
  /** Add a live execution and show it, following its steps as they come. */
  addLive = (driver: LiveDriver) => {
    const id = driver.run.id;
    this.drivers.set(id, driver);
    driver.onUpdate(() => this.liveUpdated(id));
    this.addRun({ ...driver.run });
  };
  private liveUpdated(id: string) {
    const driver = this.drivers.get(id) as LiveDriver;
    const run = { ...driver.run };
    const runs = this.state.runs.map((r) => (r.id === id ? run : r));
    if (this.run.id !== id) return this.set({ runs });
    const { following, cursor } = this.state;
    const last = run.steps.length - 1;
    this.state = { ...this.state, runs, run };
    let patch: Partial<MState> = { running: !driver.paused && !driver.ended };
    if (following && last > cursor) {
      patch.cursor = last;
      for (let i = cursor + 1; i <= last; i++) {
        const bp = this.hitAt(i);
        if (!bp) continue;
        driver.pause();
        patch = {
          cursor: i,
          following: false,
          running: false,
          stopReason: `breakpoint: ${bp.kind} ${bp.target}`,
        };
        break;
      }
    }
    if (driver.ended)
      patch = {
        ...patch,
        running: false,
        stopReason: patch.stopReason ?? "end",
        following: false,
        cursor: patch.cursor ?? (following ? last : cursor),
      };
    else if (!patch.stopReason && following) patch.stopReason = driver.paused ? "held" : "running";
    this.set(patch);
  }

  // ── focus ──
  pin = (instance: string | undefined) => this.set({ pinned: instance, selectedPath: undefined });
  /** pick a state of an instance by its path (or, without one, the process itself) */
  select = (instance: string, path?: string[]) =>
    this.set({ pinned: instance, selectedPath: path?.length ? path : undefined });

  // ── breakpoints, watches ──
  findBreakpoint(kind: MBreakpointKind, def: string, target: string) {
    return this.state.breakpoints.find(
      (b) => b.kind === kind && b.def === def && b.target === target,
    );
  }
  toggleBreakpoint = (kind: MBreakpointKind, def: string, target: string) => {
    const bp = this.findBreakpoint(kind, def, target);
    this.set({
      breakpoints: bp
        ? this.state.breakpoints.filter((b) => b !== bp)
        : [
            ...this.state.breakpoints,
            { id: `mbp${++ids}`, kind, def, target, condition: "", enabled: true },
          ],
    });
  };
  updateBreakpoint = (id: string, patch: Partial<Pick<MBreakpoint, "condition" | "enabled">>) =>
    this.set({
      breakpoints: this.state.breakpoints.map((b) => (b.id === id ? { ...b, ...patch } : b)),
    });
  removeBreakpoint = (id: string) =>
    this.set({ breakpoints: this.state.breakpoints.filter((b) => b.id !== id) });
  addWatch = (expr: string) =>
    expr.trim() && this.set({ watches: [...this.state.watches, expr.trim()] });
  removeWatch = (i: number) => this.set({ watches: this.state.watches.filter((_, j) => j !== i) });
}

export function useMulti(session: MultiSession): MState {
  return useSyncExternalStore(session.subscribe, session.getState);
}
