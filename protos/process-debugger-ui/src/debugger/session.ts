// PROTOTYPE debug session over a recorded run. Every variant drives the same session, so switching
// variants keeps the position, breakpoints and watches. "Running" replays the recording one step
// per tick; anything that would change the run (send an event, move the token, skip a step) is a
// stub that only writes to the console.

import { useSyncExternalStore } from "react";
import {
  type Data,
  eventsOf,
  findNode,
  instanceOf,
  type ProcessNode,
  type Step,
} from "@/process/model";

export type BreakpointKind = "state" | "event";

export interface Breakpoint {
  id: string;
  kind: BreakpointKind;
  /** a state key (base key, no #item) or an event name */
  target: string;
  /** an expression over the process data; empty = always */
  condition: string;
  enabled: boolean;
}

export interface ConsoleLine {
  kind: "input" | "output" | "error" | "info" | "stub";
  text: string;
}

export interface Frame {
  key: string;
  label: string;
  item?: string;
  depth: number;
  /** the step that entered this state (its latest entry) */
  enteredAt: number;
}

export type StepMode = "into" | "over" | "out";

export interface SessionState {
  cursor: number;
  running: boolean;
  /** why the session last stopped: "breakpoint …", "step", "pause", "end" */
  stopReason: string;
  breakpoints: Breakpoint[];
  watches: string[];
  console: ConsoleLine[];
  /** steps marked "skip" in the time-travel variant (stub: nothing is replayed) */
  skipped: number[];
  /** the state a variant shows in its inspector; undefined = the active leaf */
  selected?: string;
}

/** Evaluates `expr` with the data's top-level keys in scope. */
export function evaluate(expr: string, data: Data): unknown {
  const keys = Object.keys(data);
  return new Function(...keys, `return (${expr});`)(...keys.map((k) => data[k]));
}

export function breakpointHits(step: Step, bp: Breakpoint): boolean {
  if (!bp.enabled) return false;
  const matches =
    bp.kind === "event"
      ? step.event === bp.target
      : step.entered.some((k) => k.split("#")[0] === bp.target);
  if (!matches || !bp.condition.trim()) return matches;
  try {
    return Boolean(evaluate(bp.condition, step.data));
  } catch {
    return true; // a broken condition stops, like most debuggers
  }
}

/** Where a step command lands, ignoring breakpoints. */
export function stepTarget(trace: Step[], cursor: number, mode: StepMode): number {
  const last = trace.length - 1;
  const depth = trace[cursor].to.length;
  if (mode === "into" || depth === 0) return Math.min(cursor + 1, last);
  for (let i = cursor + 1; i <= last; i++) {
    const d = trace[i].to.length;
    if (mode === "over" && d <= depth) return i;
    // out: the parent of the active leaf has been left
    if (mode === "out" && (d < depth || trace[i].exited.includes(trace[cursor].to[depth - 2])))
      return i;
  }
  return last;
}

/** The active states at `cursor`, innermost first. */
export function stackAt(root: ProcessNode, trace: Step[], cursor: number): Frame[] {
  const path = trace[cursor].to;
  return path
    .map((key, depth) => {
      let enteredAt = cursor;
      while (
        enteredAt > 0 &&
        !(trace[enteredAt].entered.includes(key) && trace[enteredAt].to[depth] === key)
      )
        enteredAt--;
      return {
        key,
        label: findNode(root, key)?.label ?? key,
        item: instanceOf(key),
        depth,
        enteredAt,
      };
    })
    .reverse();
}

let ids = 0;

export class DebugSession {
  private listeners = new Set<() => void>();
  private timer: ReturnType<typeof setInterval> | undefined;
  state: SessionState;

  constructor(
    readonly process: ProcessNode,
    readonly trace: Step[],
    readonly tickMs = 350,
  ) {
    this.state = {
      cursor: 0,
      running: false,
      stopReason: "entry",
      breakpoints: [],
      watches: ["product?.name", "sections", "gaps.length"],
      console: [
        {
          kind: "info",
          text: `Paused on entry of ${process.label}. Type an expression over the process data.`,
        },
      ],
      skipped: [],
    };
  }

  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  };
  getState = () => this.state;

  private set(patch: Partial<SessionState>) {
    this.state = { ...this.state, ...patch };
    for (const fn of this.listeners) fn();
  }
  private log(...lines: ConsoleLine[]) {
    this.set({ console: [...this.state.console, ...lines] });
  }

  // ── derived ──
  get step() {
    return this.trace[this.state.cursor];
  }
  get finished() {
    return this.state.cursor === this.trace.length - 1;
  }
  stack() {
    return stackAt(this.process, this.trace, this.state.cursor);
  }
  hitAt(i: number) {
    return this.state.breakpoints.find((bp) => breakpointHits(this.trace[i], bp));
  }
  watchValue(expr: string): { value?: unknown; error?: string } {
    try {
      return { value: evaluate(expr, this.step.data) };
    } catch (e) {
      return { error: (e as Error).message };
    }
  }

  // ── execution ──
  /** Moves toward `target` and stops at the first breakpoint hit on the way (both directions). */
  private moveTo(target: number, reason: string) {
    const { cursor } = this.state;
    const dir = Math.sign(target - cursor);
    for (let i = cursor + dir; dir !== 0 && i !== target + dir; i += dir) {
      const bp = this.hitAt(i);
      if (bp && i !== target)
        return this.set({ cursor: i, stopReason: `breakpoint: ${bp.kind} ${bp.target}` });
    }
    const bp = this.hitAt(target);
    this.set({
      cursor: target,
      stopReason: bp
        ? `breakpoint: ${bp.kind} ${bp.target}`
        : target === this.trace.length - 1
          ? "end"
          : reason,
    });
  }

  stepCmd(mode: StepMode) {
    this.pause();
    this.moveTo(stepTarget(this.trace, this.state.cursor, mode), `step ${mode}`);
  }
  stepInto = () => this.stepCmd("into");
  stepOver = () => this.stepCmd("over");
  stepOut = () => this.stepCmd("out");
  stepBack = () => {
    this.pause();
    this.set({ cursor: Math.max(0, this.state.cursor - 1), stopReason: "step back" });
  };
  jumpTo = (i: number) => {
    this.pause();
    this.set({ cursor: Math.max(0, Math.min(i, this.trace.length - 1)), stopReason: "jump" });
  };
  restart = () => {
    this.pause();
    this.set({ cursor: 0, stopReason: "entry" });
  };
  /** Back to the previous breakpoint hit (or the start). */
  reverseContinue = () => {
    this.pause();
    this.moveTo(0, "start");
  };
  continue = () => {
    if (this.state.running || this.finished) return;
    this.set({ running: true, stopReason: "running" });
    this.timer = setInterval(() => {
      const i = this.state.cursor + 1;
      const bp = this.hitAt(i);
      const end = i === this.trace.length - 1;
      this.set({ cursor: i });
      if (bp || end) this.stop(bp ? `breakpoint: ${bp.kind} ${bp.target}` : "end");
    }, this.tickMs);
  };
  pause = () => {
    if (this.state.running) this.stop("pause");
  };
  private stop(reason: string) {
    clearInterval(this.timer);
    this.set({ running: false, stopReason: reason });
  }

  // ── breakpoints ──
  findBreakpoint(kind: BreakpointKind, target: string) {
    return this.state.breakpoints.find((b) => b.kind === kind && b.target === target);
  }
  toggleBreakpoint = (kind: BreakpointKind, target: string) => {
    const bp = this.findBreakpoint(kind, target);
    this.set({
      breakpoints: bp
        ? this.state.breakpoints.filter((b) => b !== bp)
        : [
            ...this.state.breakpoints,
            { id: `bp${++ids}`, kind, target, condition: "", enabled: true },
          ],
    });
  };
  updateBreakpoint = (id: string, patch: Partial<Pick<Breakpoint, "condition" | "enabled">>) => {
    this.set({
      breakpoints: this.state.breakpoints.map((b) => (b.id === id ? { ...b, ...patch } : b)),
    });
  };
  removeBreakpoint = (id: string) =>
    this.set({ breakpoints: this.state.breakpoints.filter((b) => b.id !== id) });

  // ── watches, console, selection ──
  addWatch = (expr: string) =>
    expr.trim() && this.set({ watches: [...this.state.watches, expr.trim()] });
  removeWatch = (i: number) => this.set({ watches: this.state.watches.filter((_, j) => j !== i) });
  eval = (expr: string) => {
    if (!expr.trim()) return;
    const r = this.watchValue(expr);
    this.log(
      { kind: "input", text: expr },
      r.error
        ? { kind: "error", text: r.error }
        : { kind: "output", text: JSON.stringify(r.value, null, 2) ?? "undefined" },
    );
  };
  clearConsole = () => this.set({ console: [] });
  select = (key: string | undefined) => this.set({ selected: key });

  // ── stubs: would change the run ──
  sendEvent = (event: string) =>
    this.log({
      kind: "stub",
      text: `[stub] send "${event}" to ${this.step.to.at(-1) ?? "(finished)"}`,
    });
  moveToken = (key: string) =>
    this.log({ kind: "stub", text: `[stub] move the active state to ${key}` });
  toggleSkip = (i: number) => {
    const skipped = this.state.skipped.includes(i)
      ? this.state.skipped.filter((j) => j !== i)
      : [...this.state.skipped, i];
    this.set({ skipped });
    this.log({ kind: "stub", text: `[stub] replay without steps [${skipped.join(", ")}]` });
  };

  /** Events the active leaf can fire (for "send event"). */
  availableEvents() {
    const leaf = this.step.to.at(-1);
    return leaf ? eventsOf(this.process, leaf) : [];
  }
}

export function useSession(session: DebugSession): SessionState {
  return useSyncExternalStore(session.subscribe, session.getState);
}
