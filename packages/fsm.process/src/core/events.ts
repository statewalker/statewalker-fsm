// The events of the engine's bus. Each is emitted, and awaited, as it happens: a listener (the
// history writer) has handled it before the run moves on.
import type { AgentBinding, AgentCallRecord, SpawnInputs } from "./agent-states.ts";
import type { StateDataRecord } from "./context.ts";
import type { CleanupRecord, TransitionRecord } from "./exit-records.ts";
import type { FormChangeKind } from "./forms.ts";
import type { JobRecord } from "./job-records.ts";
import type { OutputsBaseline } from "./outputs.ts";
import type { Actor } from "./ports.ts";

export type EngineEvents = {
  /**
   * An instance started: the root instance of a new run, or a child instance when it is spawned
   * (a child waiting its turn has started, and enters its first states when its turn comes).
   */
  "instance.started": {
    run: string;
    instance: string;
    process: string;
    hash: string;
    variables: Record<string, unknown>;
    actor: Actor;
    /** A child's parent: the instance and the visit of the state that spawned it. */
    parent?: { instance: string; state: string; visit: number };
    /** A child's item. */
    item?: unknown;
    /** A child's: its spawning state's declared inputs at spawn time (its agents' context). */
    spawnInputs?: SpawnInputs;
    /** The root's: the pinned closure, the definition hashes of every process the run can reach. */
    pinned?: string[];
    /** The root's, in a continuation: the run it continues. */
    continuedFrom?: string;
    /** The root's, in a continuation: the files carried over (paths relative to the run folder). */
    carried?: string[];
    /** The root's: the run's binding of agent adapters, when it has one. */
    agents?: AgentBinding;
  };
  /** An agent state's visit recorded an agent call. */
  "agent.call": {
    run: string;
    instance: string;
    state: string;
    visit: number;
    record: AgentCallRecord;
  };
  /**
   * A job record of an instance was written (statewalker-root#696): started, running, or its
   * outcome. The record is already durable in the run store; history commits it with the run.
   */
  "job.recorded": {
    run: string;
    instance: string;
    record: JobRecord;
  };
  /**
   * A leaf's trigger was evaluated (statewalker-root#693), whatever it gave: a proposal goes to the
   * gate and is reported by its step. Lets a waiter (`history.settled`) look again.
   */
  "trigger.evaluated": { run: string; instance: string; state: string; visit: number };
  /** A leaf visit read its declared outputs on entry, before its handlers ran. */
  "outputs.read": { run: string; instance: string } & OutputsBaseline;
  /** The gate committed an event: the instance moved from one active path to another. */
  step: {
    run: string;
    instance: string;
    /** Numbered from the start of the run. */
    step: number;
    event: string;
    /** The states the step entered, with the number of each one's new visit. */
    visits: Record<string, number>;
    facts?: Record<string, unknown>;
    /**
     * `start`: step 0, entering the first states; `trigger`: proposed by a trigger; `check`: a
     * failed step check; `forced`: by an actor; `timer`: a timer fired (its facts give the timer's
     * id, `fireAt` and `firedAt`).
     */
    source: "start" | "trigger" | "check" | "forced" | "timer" | "moved";
    from: string[];
    to: string[];
    actor?: Actor;
    /**
     * The chart asks for a run commit at this step (statewalker-fsm#381): a file of the instance
     * declared `commit: "on-write"` changed since its last step, or a state declared
     * `commit: "on-exit"` was left. Not part of the step's history entry.
     */
    commit?: true;
  };
  /** An instance ended. */
  "instance.ended": {
    run: string;
    instance: string;
    status: "completed" | "failed" | "cancelled" | "terminated";
    event: string;
    /** The chart asks for a run commit at the end, as at a step. */
    commit?: true;
    /** The root's, when its end continues the run: the id of the run it continues as. */
    continuedAs?: string;
  };
  /**
   * An instance received a cancel: from `actor` (the run was cancelled), or from the engine (no
   * actor: the state that spawned it exited). `handled`: its chart took the `cancel` event.
   */
  "instance.cancel": {
    run: string;
    instance: string;
    actor?: Actor;
    at: number;
    handled: boolean;
  };
  /**
   * A run is terminated: every instance unwinds (its exits run) and ends. `reason`: an actor asked,
   * or a cancel's grace period passed.
   */
  "run.terminated": { run: string; actor?: Actor; reason: "requested" | "grace"; at: number };
  /**
   * A file of an instance's own data, or of the run's shared data (`shared`), was written
   * (`content`) or removed (`null`): emitted once the store holds it, never for a refused write.
   * For a shared file, a listener that stamps the write (the history) sets `version` to its stamp:
   * that is the file's new version.
   */
  "data.written": {
    run: string;
    instance: string;
    path: string;
    content: string | null;
    shared?: boolean;
    version?: string;
  };
  /** A run commit was made: the run's repository now holds everything up to `stamp`. */
  "run.committed": { run: string; commit: string; stamp: string };
  /** A proposal was dropped: its visit had ended, or the instance had. */
  "proposal.dropped": { run: string; instance: string; event: string; reason: string };
  /**
   * A visit's state data changed: a view shown (or its actions changed), a request opened, a
   * request answered or declined (by `actor`, or by its deadline), an action run (by `actor`), a
   * request expired at its deadline, or withdrawn (a cancelled run), or an open request's draft
   * kept (by `actor`). `record` is whole.
   */
  "state.data": {
    run: string;
    instance: string;
    change: FormChangeKind;
    record: StateDataRecord;
    actor?: Actor;
    /** For `ran`: the action that ran. */
    action?: string;
    /** For `answered`: who answered as `actor` (a debugger with `run.change`). */
    by?: Actor;
  };
  /**
   * A debugger edited an instance's data (`run.change`): its variables (as they are now in the
   * instance), and the files it wrote or removed (each one also a `data.written` before it).
   */
  "data.edited": {
    run: string;
    instance: string;
    actor: Actor;
    at: number;
    files?: string[];
  };
  /** A visit's state data was removed: its state exited. */
  "state.data.removed": {
    run: string;
    instance: string;
    state: string;
    visit: number;
    key: string;
  };
  /**
   * A visit recorded a cleanup (`ctx.onExit`), changed it, or ran it (`done`): `record` is whole.
   * Its state's exit runs it (statewalker-root#695).
   */
  cleanup: { run: string; instance: string; record: CleanupRecord };
  /**
   * A transition with exits began (stored before its first exit), or one of its exits is done
   * (statewalker-root#695): `transition` is whole. A cancel the chart does not handle and a
   * terminate unwind every active state the same way. The step (or the end) that finishes it
   * comes after.
   */
  transition: { run: string; instance: string; transition: TransitionRecord };
  /** A line a state handler or trigger logged. */
  log: {
    run: string;
    instance: string;
    state: string[];
    message: string;
    data?: Record<string, unknown>;
  };
};
