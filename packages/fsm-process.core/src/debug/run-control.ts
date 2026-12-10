// Run control: the one object every debugger of a live run shares (spec statewalker-root#650,
// "Engine API and debugging"). It holds whether the run runs or is paused, why it stopped, its
// breakpoints and its held proposals, and it pauses, continues and steps the run through the
// gate's controls. Stepping commits one held proposal: `into` stops at the next proposal
// anywhere; `over` lets the steps inside the states it enters run, and stops at the stepped
// instance's next proposal at the same depth or above; `out` runs until the stepped instance has
// left its innermost composite state (or ended). With `focus`, only the stepped instance moves:
// the other instances' proposals wait.
import type { Actor, Engine, HeldProposal, PendingProposal, RunHandle } from "../core/index.ts";
import { type Breakpoint, type BreakpointState, RunBreakpoints } from "./breakpoints.ts";
import type { StoredControl } from "./debug-store.ts";

/** Why a paused run stopped. */
export type StopReason = "entry" | "pause" | "step" | "breakpoint";

export type Stop = {
  reason: StopReason;
  /** When, on the engine's clock. */
  at: number;
  /** The instance whose proposal it stopped at, if any. */
  instance?: string;
  /** Who paused it. */
  actor?: Actor;
  /** The breakpoint that stopped it. */
  breakpoint?: string;
  /** The event whose proposal an event breakpoint stopped before (it waits, held). */
  event?: string;
  /** What it stopped at, readable. */
  description?: string;
};

export type StepKind = "into" | "over" | "out";

export type StepRequest = {
  kind?: StepKind;
  /** The instance to step: its oldest held proposal. The oldest held proposal when absent. */
  instance?: string;
  /** Only the stepped instance moves: the others' proposals wait. */
  focus?: boolean;
};

/** Run control as JSON: what every debugger of the run sees. */
export type RunControlState = {
  run: string;
  /** `paused`: proposals wait; `stepping`: an over or out step runs; `running`. */
  status: "running" | "paused" | "stepping";
  stopped?: Stop;
  held: HeldProposal[];
  breakpoints: BreakpointState[];
};

/** A live run that cannot be controlled as asked: not paused, nothing held. */
export class RunControlError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RunControlError";
  }
}

/** What of Run control outlives its host: the debug store keeps it beside the run. */
export type KeptControl = Omit<StoredControl, "layout" | "run">;

type Mode = { kind: "over" | "out"; instance: string; depth: number; focus: boolean };

/**
 * An extra rule on proposals: breakpoints. It sees each proposal before it commits (while the run
 * is not paused) and says whether the run stops there.
 */
export type ProposalCheck = (
  instance: string,
  proposal: PendingProposal,
) => Omit<Stop, "at" | "instance"> | undefined;

export class SharedRunControl {
  readonly run: string;
  private readonly handle: RunHandle;
  private readonly now: () => number;
  private mode: Mode | undefined;
  private stopped: Stop | undefined;
  private readonly listeners = new Set<(state: RunControlState) => void>();
  private readonly checks = new Set<ProposalCheck>();
  private readonly offHeld: () => void;
  /** The proposal a breakpoint stopped at: continuing or stepping lets it through once. */
  private stoppedAt: PendingProposal | undefined;
  /**
   * Restored from a stop before an event: that proposal, made again on this host, passes once
   * (as `stoppedAt` would have let it).
   */
  private passOnce: { instance: string; event: string } | undefined;
  private readonly breakpoints: RunBreakpoints;
  private readonly keep: ((kept: KeptControl) => void) | undefined;
  /** What `keep` was last given, as JSON: an unchanged state is not given again. */
  private kept: string | undefined;

  /**
   * `restored`: the state a debugger left (its breakpoints, and why it stopped while the run is
   * still held); `keep` receives each change of what outlives the host.
   */
  constructor(
    handle: RunHandle,
    options: {
      now(): number;
      bus: Engine["bus"];
      restored?: KeptControl;
      keep?: (kept: KeptControl) => void;
    },
  ) {
    this.run = handle.id;
    this.handle = handle;
    this.now = options.now;
    if (handle.control.isHeld) this.stopped = { reason: "entry", at: this.now() };
    handle.control.intercept((instance, proposal) => this.intercept(instance, proposal));
    this.offHeld = handle.control.onHeld(() => this.notify());
    this.breakpoints = new RunBreakpoints(
      handle,
      options.bus,
      (stop) => this.stop(stop),
      () => this.notify(),
    );
    this.addCheck((instance, proposal) => this.breakpoints.checkProposal(instance, proposal));
    const restored = options.restored;
    if (restored) {
      this.breakpoints.restore(restored.breakpoints);
      if (restored.paused && restored.stopped && handle.control.isHeld) {
        this.stopped = { ...restored.stopped };
        const { instance, event } = restored.stopped;
        if (instance !== undefined && event !== undefined) this.passOnce = { instance, event };
      }
    }
    this.keep = options.keep;
    // What is stored now: a restored state that no longer holds (the run runs) is stored again.
    this.kept = restored ? JSON.stringify(restored) : undefined;
    this.save();
  }

  /** What outlives the host: whether a debugger holds the run, why it stopped, the breakpoints. */
  toKept(): KeptControl {
    return {
      // Stepping (over or out) holds it too: it stops once the step is done.
      paused: !!(this.stopped || this.mode),
      ...(this.stopped ? { stopped: { ...this.stopped } } : {}),
      breakpoints: this.breakpoints.list(),
    };
  }

  /** The state every debugger sees. */
  toJSON(): RunControlState {
    const control = this.handle.control;
    return {
      run: this.run,
      status: control.isHeld ? "paused" : this.mode ? "stepping" : "running",
      ...(this.stopped ? { stopped: { ...this.stopped } } : {}),
      held: control.held,
      breakpoints: this.breakpoints.list(),
    };
  }

  /** Called on every change; returns an unsubscribe. */
  onUpdate(listener: (state: RunControlState) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /** Adds a rule that may stop the run at a proposal; returns its removal. */
  addCheck(check: ProposalCheck): () => void {
    this.checks.add(check);
    return () => this.checks.delete(check);
  }

  /** Stops the run now: proposals wait from here on (also those queued but not committed). */
  stop(stop: Omit<Stop, "at">): void {
    this.handle.control.hold();
    this.mode = undefined;
    this.stopped = { ...stop, at: this.now() };
    this.notify();
  }

  pause(actor: Actor): void {
    this.stop({ reason: "pause", actor });
  }

  continue(): void {
    this.mode = undefined;
    this.stopped = undefined;
    this.handle.control.release();
    this.notify();
  }

  /** Commits one held proposal (see the kinds above). Resolves false when none was held. */
  async step(request: StepRequest = {}): Promise<boolean> {
    const control = this.handle.control;
    if (!control.isHeld) throw new RunControlError(`run ${this.run} is not paused`);
    const held = control.held;
    const first = held.find((h) => !request.instance || h.instance === request.instance);
    if (!first) {
      const which = request.instance ? ` of ${request.instance}` : "";
      throw new RunControlError(`run ${this.run} holds no proposal${which}`);
    }
    const kind = request.kind ?? "into";
    const pick = (h: HeldProposal) => h.id === first.id;
    if (kind === "into") {
      const committed = await control.step(pick);
      this.stopped = { reason: "step", at: this.now(), instance: first.instance };
      this.notify();
      return committed;
    }
    this.mode = {
      kind,
      instance: first.instance,
      depth: this.pathOf(first.instance)?.length ?? 0,
      focus: !!request.focus,
    };
    this.stopped = undefined;
    const committed = await control.step(pick);
    control.release();
    this.notify();
    return committed;
  }

  /** Replaces the run's breakpoints; throws (setting none) on one it cannot set. */
  setBreakpoints(breakpoints: Breakpoint[]): BreakpointState[] {
    const set = this.breakpoints.set(breakpoints);
    this.notify();
    return set;
  }

  /** Detaches from the run. */
  close(): void {
    this.handle.control.intercept(undefined);
    this.offHeld();
    this.breakpoints.close();
    this.listeners.clear();
  }

  private pathOf(instance: string): string[] | undefined {
    const found = this.handle.snapshot().find((s) => s.instance === instance);
    return found?.status === "running" ? found.machine.path : undefined;
  }

  private intercept(instance: string, proposal: PendingProposal): boolean {
    const mode = this.mode;
    if (mode) {
      const path = this.pathOf(mode.instance);
      if (path && mode.focus && instance !== mode.instance) return true;
      const reached =
        !path ||
        (instance === mode.instance &&
          (mode.kind === "over" ? path.length <= mode.depth : path.length < mode.depth));
      if (reached) {
        this.stop({ reason: "step", instance, description: `${instance}: ${proposal.event}` });
        return true;
      }
    }
    if (proposal === this.stoppedAt) {
      this.stoppedAt = undefined;
      return false;
    }
    const pass = this.passOnce;
    if (pass && pass.instance === instance && pass.event === proposal.event) {
      this.passOnce = undefined;
      return false;
    }
    for (const check of this.checks) {
      const stop = check(instance, proposal);
      if (stop) {
        this.stop({ ...stop, instance });
        this.stoppedAt = proposal;
        return true;
      }
    }
    return false;
  }

  /** Gives `keep` what outlives the host, when it changed. */
  private save() {
    if (!this.keep) return;
    const kept = this.toKept();
    const json = JSON.stringify(kept);
    if (json === this.kept) return;
    this.kept = json;
    this.keep(kept);
  }

  private notify() {
    this.save();
    if (!this.listeners.size) return;
    const state = this.toJSON();
    for (const listener of [...this.listeners]) {
      try {
        listener(state);
      } catch {
        // A debugger's listener never stops the run.
      }
    }
  }
}
