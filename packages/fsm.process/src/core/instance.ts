// One instance: a process's chart running on @statewalker/fsm. Entering a state starts a visit:
// its handlers (every layer's export named after the state), then, for a leaf, its trigger is
// armed. A visit runs detached from the machine, so a long handler never blocks a commit.
// Triggers are evaluated over the data they declare (statewalker-root#693): when armed, by
// dependency after every write the engine makes or is told of, on the clock, and once on load.
// Their proposals go to the gate; the gate commits them here, one at a time, after the step checks.
import { FsmProcess, type FsmState, isStateTransitionEnabled, STATUS_LEAF } from "@statewalker/fsm";
import {
  ACTOR_KINDS,
  type AskSpec,
  affects,
  type ChartEvent,
  type CompiledTable,
  type DataKey,
  type DataSpecs,
  declaredFileOf,
  ENGINE_EVENTS,
  evaluateEntry,
  evaluateWithShared,
  instanceFolderPath,
  instancePathProblem,
  kindOf,
  type ListEntry,
  listMatching,
  notAnInstancePath,
  type ProcessState,
  parseDuration,
  parseKey,
  type TriggerReask,
  triggerReaskOf,
} from "../definitions/index.ts";
import {
  createWorkflowStep,
  type StepWait,
  type StoredEvent,
  type WorkflowStep,
} from "../workflows/index.ts";
import { AGENT_JOB, type AgentOutcome, agentExecutor, agentTurnKey } from "./agent-jobs.ts";
import {
  type AgentBinding,
  type AgentCallRecord,
  type AgentStates,
  exitReasons,
  isAgentState,
  type SpawnOrigin,
  visitReason,
} from "./agent-states.ts";
import { pendingOf } from "./agent-transcript.ts";
import { checkedBlocks, resolveBlocks } from "./blocks.ts";
import { type BudgetCall, budgetFacts } from "./budget-records.ts";
import { isStepBudgetError, type StepBudgetError } from "./budgets.ts";
import { CommitRequests } from "./commit-requests.ts";
import type {
  ExitContext,
  Proposal,
  SharedData,
  StateContext,
  StateDataRecord,
  StateFiles,
  StateInfo,
} from "./context.ts";
import { CONTEXT_DATA, contextData } from "./context-runtime.ts";
import { DeadlineError, withDeadline } from "./deadline.ts";
import {
  type CleanupRecord,
  copyTransition,
  exitsOf,
  failedAttempt,
  isMove,
  isSettled,
  keptCleanups,
  moveTarget,
  newCleanup,
  pathOf,
  pendingCleanups,
  putCleanup,
  readCleanups,
  readTransition,
  storedCleanups,
  type TransitionRecord,
} from "./exit-records.ts";
import { attemptContext, exitContext, runCleanup } from "./exits.ts";
import { utf8Extents, utf8Text } from "./extents.ts";
import { answerOf, type FormChangeKind, formToProblem } from "./forms.ts";
import type { Gate, PendingProposal } from "./gate.ts";
import { checkJobKey, type JobRecord, type JobRequest } from "./job-records.ts";
import { type JobExecutor, Jobs, type JobView } from "./jobs.ts";
import { dataFolder, jobStagingFolder } from "./layout.ts";
import { nextTurn } from "./next-turn.ts";
import {
  absentOutputs,
  type OutputDigests,
  type OutputsBaseline,
  outputsBaseline,
  readOutputDigests,
  unchangedOutputs,
} from "./outputs.ts";
import type { Actor, LoadedProcess, RunFiles } from "./ports.ts";
import { SPAWN_JOB, type SpawnInput, spawnJob } from "./spawn-jobs.ts";
import { STEP_HOST, type StepHost } from "./step-host.ts";
import { loadStepJournal, type StepJournal } from "./step-journal.ts";
import {
  bundleEntry,
  bundleTable,
  entryWatch,
  hasEntry,
  tableData,
  tableTrigger,
  withTriggerReask,
} from "./table-trigger.ts";
import {
  byFireAt,
  deadlineRequest,
  graceTimer,
  requestTimers,
  stateTimers,
  stepWakeTimer,
  type Timer,
  timeoutTimerId,
  timerKind,
  triggerWakeTimer,
} from "./timers.ts";
import { moveOps, planTransition, unwindingOps } from "./transition.ts";
import {
  isDelivered,
  markDelivered,
  newRecord,
  readRecords,
  storedRecords,
  type TriggerRecord,
} from "./trigger-records.ts";
import {
  fileKey,
  formKey,
  jobKey,
  type LoadedTrigger,
  type TriggerData,
  TriggerSnapshot,
  triggerInput,
  varKey,
} from "./triggers.ts";
import { VisitForms } from "./visit-forms.ts";

/** A debugger's change that cannot be made: no such instance, timer or path. */
export class RunChangeError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RunChangeError";
  }
}

/** The engine event a failed step check commits; a chart routes it like any event. */
export const FAILED = ENGINE_EVENTS.failed;

/** The engine event a failed child sends to the state that spawned it. */
export const CHILD_FAILED = ENGINE_EVENTS.childFailed;

/** The event a cancel delivers; a chart may handle it (a compensation state). */
export const CANCEL = ENGINE_EVENTS.cancel;

/**
 * Whether a running instance's snapshot is of one that started: it entered states (a child
 * waiting its turn has not). One with an empty path has started and not ended yet when an
 * unwinding's exits are all done, or its last step is recorded, while its end retries cleanups.
 */
export const hasStarted = (state: Pick<InstanceState, "machine" | "transition" | "visits">) =>
  state.machine.path.length > 0 ||
  state.transition !== undefined ||
  Object.keys(state.visits).length > 0;

/** The event a terminated instance ends on. */
export const TERMINATE = "terminate";

/**
 * A cancel an instance received: who asked (absent when the engine did, its spawning state having
 * exited), when, and whether its chart handled the `cancel` event.
 */
export type CancelRecord = {
  actor?: Actor;
  at: number;
  handled: boolean;
  /** The end of the run's grace period (on the root instance), past which it is terminated. */
  graceUntil?: number;
};

export type StepCheck =
  | "inputs"
  | "outputs"
  | "events"
  | "error"
  | "spawn"
  | "child"
  | "ask"
  | "timer"
  | "timeout"
  | "agent"
  | "show"
  | "budget";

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
  source: "start" | "trigger" | "check" | "forced" | "timer" | "moved";
  from: string[];
  to: string[];
  actor?: Actor;
  /**
   * The chart asks for a run commit at this step (commit-requests.ts): a file declared
   * `commit: "on-write"` changed since the instance's last step, or a state declared
   * `commit: "on-exit"` was left.
   */
  commit?: true;
};

export type InstanceEnd = {
  status: "completed" | "failed" | "cancelled" | "terminated";
  event: string;
  /** The chart asks for a run commit at the end, as at a step ({@link CommittedStep.commit}). */
  commit?: true;
};

/**
 * An instance as a snapshot holds it: enough to rebuild it and continue. `machine` is the state
 * machine at rest: its last event and the active path (empty once it ended).
 */
export type InstanceState = {
  status: "running" | InstanceEnd["status"];
  machine: { event?: string; path: string[] };
  /** The number of visits of each state so far. */
  visits: Record<string, number>;
  variables: Record<string, unknown>;
  /** The state data of the active visits (absent when there is none). */
  stateData?: StateDataRecord[];
  /**
   * The trigger records of the active visits, outermost first (absent when there is none): see
   * trigger-records.ts. Timers are not stored: they are recomputed from these and the data.
   */
  triggers?: TriggerRecord[];
  /** The cancel it received: it ends `cancelled` (unless it fails). */
  cancel?: CancelRecord;
  /** The cleanups the active visits recorded (`ctx.onExit`; absent when none): exit-records.ts. */
  cleanups?: CleanupRecord[];
  /**
   * The transition under way (exit-records.ts): stored before its first exit, finished on resume
   * before anything else. `machine.path` is then the path between its exits.
   */
  transition?: TransitionRecord;
  /** Why each state was last left, when with a reason (absent when there is none). */
  reasons?: Record<string, string>;
  /**
   * The outputs baselines of the active leaf visits (see outputs.ts; absent when none): a visit
   * resumed later checks its outputs against its first start.
   */
  outputs?: OutputsBaseline[];
};

export type InstanceOptions = {
  run: string;
  /** Milliseconds each exit handler and cleanup attempt has (absent: no deadline). */
  exitTimeout?: number;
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
  /**
   * Called for each write (`content`) or removal (`null`) of the instance's files, once the file
   * is stored or removed: a write the store refused is not reported (statewalker-fsm#168).
   */
  onWrite(path: string, content: string | null): Promise<void>;
  /**
   * Checks a new spawn of a visit (statewalker-root#696): throws a {@link SpawnError} when a step
   * check fails (an undeclared process, bad parameters, a limit). Its job's executor (`spawn`
   * among `executors`) creates the child.
   */
  checkSpawn?(visit: VisitRef, input: SpawnInput, key: string): void;
  /** Called when a visit ends (its state exited). */
  onVisitEnd?(visit: VisitRef): void;
  /** Called (awaited) for each change of the state data. */
  onData?(
    change: FormChangeKind,
    record: StateDataRecord,
    actor?: Actor,
    action?: string,
  ): Promise<void>;
  /** Called (awaited) when a record of the state data is removed (its visit ended). */
  onDataRemoved?(record: StateDataRecord): Promise<void>;
  /** Called once the state data of a snapshot is put back (a resume), before anything runs. */
  onDataRestored?(): void;
  /** Called after each evaluation of a leaf's trigger. */
  onEvaluated?(visit: VisitRef): void;
  /** Called when the instance's timers may have changed: the engine arms its alarm again. */
  onTimers?(): void;
  /**
   * A child of this instance, as `child:<instance>` reads it (undefined when there is none):
   * frozen, the same object until the child changes. Triggers get it as is, uncopied
   * (statewalker-fsm#217).
   */
  child?(instance: string): unknown;
  /** The children of this instance (`child:*`). */
  children?(): string[];
  /**
   * The summary of the children of its latest visit of `state` (`children:<state>`), frozen, the
   * same object until one of them changes (core/children-summary.ts; statewalker-fsm#280).
   */
  childrenOf?(state: string, visit: number): unknown;
  /** The entries of a folder of the run's shared data (`shared:/<folder>/*`). */
  listShared?(folder: string): Promise<ListEntry[]>;
  /** Called (awaited) when it receives a cancel, before it handles it. */
  onCancel?(record: CancelRecord): Promise<void>;
  /** Called when the grace period of a cancel it received passed (its `cancel` timer). */
  onGraceOver?(): void;
  /** The agent-states hook; without it, agent states fail at their start. */
  agents?: AgentStates;
  /** The run's binding of agent adapters. */
  binding?: AgentBinding;
  /** A child instance's origin (its agent calls' context): the parent's process and spawning state. */
  spawnedBy?(): SpawnOrigin | undefined;
  /** Called (awaited) for each agent call recorded. */
  onAgentCall?(state: string, visit: number, record: AgentCallRecord): Promise<void>;
  /** The host's job executors, by kind (jobs.ts); a job of another kind fails. */
  executors?: Record<string, JobExecutor>;
  /** Called (awaited) after each write of one of its job records. */
  onJob?(record: JobRecord): Promise<void>;
  /** Called (awaited) when a leaf visit read its outputs baseline, before its handlers run. */
  onOutputs?(baseline: OutputsBaseline): Promise<void>;
  /** Called (awaited, in order) when a visit recorded, changed or ran a cleanup. */
  onCleanup?(record: CleanupRecord): Promise<void>;
  /** Called (awaited) when a transition with exits begins, and after each of its exits. */
  onTransition?(transition: TransitionRecord): Promise<void>;
};

type Visit = {
  info: StateInfo;
  number: number;
  active: boolean;
  committed: boolean;
  controller: AbortController;
  /** Declared outputs as they were on its first start (outputs.ts), to check they changed. */
  outputsOnEntry?: OutputDigests;
  /** The configs from the root down to this state. */
  chain: ProcessState[];
  /** Why its timers could not be armed on entry: the visit fails its `timer` check. */
  timerProblems?: string[];
  /** True while its cleanups run (after it exited): they may still write. */
  cleaning?: boolean;
  /** Its trigger record (stored): its entry time, whether its trigger is armed, its cursor. */
  record: TriggerRecord;
  /** The leaf's trigger, once armed. */
  trigger?: LoadedTrigger;
  /** True once its handlers finished: its trigger may be evaluated. */
  ready: boolean;
  /** Why its trigger could not be armed: the visit fails its `error` check when it starts. */
  armProblem?: string;
  /** The trigger's arming exceeded its step budget: the visit fails its `budget` check. */
  armBudget?: StepBudgetError;
  /** The wake-up times its trigger's last evaluation gave. */
  wakes: number[];
  /** The waits of the step API in its handlers (`ctx.step`), woken by its `step` timer. */
  stepWaits: Set<StepWaiter>;
  /** The proposal its trigger made and the gate has not committed or dropped yet (its JSON). */
  proposed?: string;
  /** What its trigger's evaluations keep from one to the next (triggers.ts). */
  snapshot?: TriggerSnapshot;
  /** Its evaluation of changed data, queued and not started: later changes are read by it. */
  queued?: Promise<void>;
};

/** A wait of the step API: until `at`, or an event of `type`; `rest` when the code only waits. */
type StepWaiter = {
  at: number;
  type?: string;
  rest: boolean;
  wake(why: "timeout" | "event"): void;
};

/** The key of a visit's agent calls. */
const callKey = (state: string, visit: number) => `${state}\u0000${visit}`;

function dataPath(path: string): string {
  if (instancePathProblem(path)) throw notAnInstancePath(path);
  return path;
}

/**
 * The instance's own files: its data folder in the run store (see layout.ts). Each write and
 * removal is reported (awaited) once the store has done it: the history logs only what the live
 * run has. A write the store refuses throws to its caller and logs nothing (statewalker-fsm#168);
 * a stop between the file and its entry leaves the file without an entry, which the handler,
 * run again on resume, writes again.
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
      // A decoder per read: a streaming decoder shared by reads that interleave mixes their bytes.
      return utf8Text(files.read(target));
    },
    async write(path, content) {
      // In extents: the text is the one whole copy (statewalker-fsm#227).
      await files.write(full(path), utf8Extents(content));
      await onWrite(path, content);
    },
    exists: (path) => files.exists(full(path)),
    async remove(path) {
      const removed = await files.remove(full(path));
      if (removed) await onWrite(path, null);
      return removed;
    },
    async removeFolder(path) {
      const folder = full(instanceFolderPath(path));
      if (!(await files.exists(folder))) return;
      const found: string[] = [];
      for await (const entry of files.list(folder, { recursive: true })) {
        if (entry.kind === "file") found.push(entry.path);
      }
      // Each file is removed and reported on its own: the history replays file removals.
      for (const target of found.sort()) {
        if (await files.remove(target)) await onWrite(target.slice(base.length + 1), null);
      }
      await files.remove(folder);
    },
  };
}

const spawnedByOf = (origin: SpawnOrigin | undefined) => (origin ? { spawnedBy: origin } : {});

/** The state `key` resolves to from `chain`: the nearest definition, as @statewalker/fsm does. */
function resolveState(chain: ProcessState[], key: string): ProcessState {
  for (let i = chain.length - 1; i >= 0; i--) {
    const found = chain[i].states?.find((s) => s.key === key);
    if (found) return found;
  }
  return { key };
}

const isLeaf = (config: ProcessState) => !config.states?.length && !config.transitions?.length;

export class Instance {
  readonly id: string;
  private readonly options: InstanceOptions;
  private readonly fsm: FsmProcess;
  private readonly files: StateFiles;
  /** The form records of the active visits (visit-forms.ts). */
  readonly data: VisitForms;
  private readonly chains = new WeakMap<FsmState, ProcessState[]>();
  private readonly visits = new Map<FsmState, Visit>();
  private readonly counts = new Map<string, number>();
  /** The outputs baselines a resume restored, by `<state>\u0000<visit>`, until their visit reads them. */
  private readonly baselines = new Map<string, OutputDigests>();
  /** Why each state was last left, when with a reason. */
  private readonly reasons: Record<string, string> = {};
  private ended = false;
  private endStatus: InstanceEnd["status"] | undefined;
  private cancelRecord: CancelRecord | undefined;
  /** The ids of the timers fired whose firing is not committed yet. */
  private readonly firing = new Set<string>();
  /** Its recorded jobs, loaded when it starts or resumes. */
  private jobTable: Jobs | undefined;
  /** The cleanups the active visits recorded, in the order first recorded (exit-records.ts). */
  private readonly cleanups: CleanupRecord[] = [];
  /** Visits whose handlers are running (runVisit). */
  private runningHandlers = 0;
  /**
   * Handlers that only wait in the step API: every step call they have in flight is in a resting
   * wait (a sleep, a retry's delay, an event), none runs a callback. They rest.
   */
  private restingSteps = 0;
  /** Its step journal (`ctx.step`), loaded when first used. */
  private stepJournal: Promise<StepJournal> | undefined;
  /** Retries of cleanups a failed attempt left pending, one at a time. */
  private retrying: Promise<void> = Promise.resolve();
  /** The transition under way, from its store before its first exit to its step (or end). */
  private transition: TransitionRecord | undefined;
  /** Set once a terminate began: no commit goes on, every state unwinds, it ends `terminated`. */
  private terminating = false;
  /** The exit in flight, if any: a terminate waits for it before it unwinds the rest. */
  private exiting: Promise<void> | undefined;
  /** The cleanup records reported so far, in order (`onCleanup`). */
  private reporting: Promise<void> = Promise.resolve();
  /** The trigger records of the active visits, by state key (restored ones until re-entered). */
  private readonly records = new Map<string, TriggerRecord>();
  /** Each variable's JSON when the triggers last saw it: what a write changed. */
  private readonly seenVariables = new Map<string, string>();
  /** Evaluations run one at a time. */
  private evaluating: Promise<void> = Promise.resolve();
  /** The evaluations queued or running. */
  private pendingEvaluations = 0;
  /** The end of a cancel's grace period, once armed. */
  private graceUntil: number | undefined;
  /** The states entered by the dispatch in progress. */
  private entering: { visits: Record<string, number>; started: Visit[] } | undefined;
  /** The run commits the chart asks for since the last step (statewalker-fsm#381). */
  private readonly commits: CommitRequests;

  constructor(options: InstanceOptions) {
    this.options = options;
    this.id = options.id;
    this.commits = new CommitRequests(options.process.bundle.chart);
    this.files = instanceFiles(
      options.files,
      dataFolder(options.run, options.id),
      async (path, content) => {
        this.commits.wrote(path, content);
        // The triggers read the file only once it and its entry are stored.
        await options.onWrite(path, content);
        this.written([fileKey(path)]);
      },
    );
    this.data = new VisitForms({
      now: () => options.now(),
      resolve: (blocks) => resolveBlocks(blocks, options.files, options.run, options.id),
      readFile: (path) => this.files.read(path),
      onChange: async (change, record, actor, action) => {
        await options.onData?.(change, record, actor, action);
      },
      onRemoved: async (record) => {
        await options.onDataRemoved?.(record);
      },
      changed: (key) => this.changed([formKey(key)]),
      onError: (record, error) => {
        const visit = [...this.visits.values()].find(
          (v) => v.active && v.info.key === record.state && v.number === record.visit,
        );
        if (!visit) return;
        this.options.log(visit.info.path, "show failed", { error: String(error) });
        const message = error instanceof Error ? error.message : String(error);
        this.fail(visit, "show", `${record.key}: ${message}`);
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

  /** The cancel it received, if any. */
  get cancelled(): CancelRecord | undefined {
    return this.cancelRecord;
  }

  /** The keys of the active states, from the root down; empty once the instance ended. */
  activePath(): string[] {
    if (this.endStatus === "terminated") return [];
    const path: string[] = [];
    for (let s: FsmState | undefined = this.fsm.state; s; s = s.parent) path.unshift(s.key);
    return path;
  }

  /**
   * Enters the chart's initial states. `onStarted` gets the states entered and their visits; the
   * visits start once it resolves (so their writes and proposals come after it is recorded).
   */
  async start(onStarted: (visits: Record<string, number>) => Promise<void>): Promise<void> {
    await this.loadJobs();
    this.rememberVariables();
    const { alive, visits, started } = await this.dispatch("");
    await this.armEntered(started);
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
    if (this.ended) return;
    for (const visit of visits) void this.runVisit(visit);
  }

  /** Copies of the values of the variables `names` now (absent ones left out). */
  variableValues(names: string[]): Record<string, unknown> {
    const out: Record<string, unknown> = {};
    for (const name of names) {
      if (name in this.options.variables) out[name] = structuredClone(this.options.variables[name]);
    }
    return out;
  }

  /** The instance as a snapshot holds it. */
  state(): InstanceState {
    const stateData = this.data.list();
    const triggers = this.ended ? undefined : storedRecords(this.activeRecords());
    const over = this.endStatus !== undefined;
    const cleanups = storedCleanups(this.cleanups);
    const transition = !over && this.transition ? copyTransition(this.transition) : undefined;
    const reasons = { ...this.reasons };
    const outputs: OutputsBaseline[] = [];
    for (const v of this.visits.values()) {
      const entry = v.outputsOnEntry ?? this.baselines.get(callKey(v.info.key, v.number));
      const baseline = v.active ? outputsBaseline(v.info.key, v.number, entry) : undefined;
      if (baseline) outputs.push(baseline);
    }
    return {
      status: this.endStatus ?? "running",
      machine: {
        ...(this.fsm.event !== undefined ? { event: this.fsm.event } : {}),
        path: transition ? pathOf(transition) : this.activePath(),
      },
      visits: Object.fromEntries(this.counts),
      variables: structuredClone(this.options.variables),
      ...(stateData.length ? { stateData } : {}),
      ...(triggers ? { triggers } : {}),
      ...(this.cancelRecord ? { cancel: structuredClone(this.cancelRecord) } : {}),
      ...(cleanups ? { cleanups } : {}),
      ...(transition ? { transition } : {}),
      ...(Object.keys(reasons).length ? { reasons } : {}),
      ...(outputs.length ? { outputs } : {}),
    };
  }

  /** The trigger records of the active path, outermost first. */
  private activeRecords(): TriggerRecord[] {
    const out: TriggerRecord[] = [];
    for (const key of this.activePath()) {
      const record = this.records.get(key);
      if (record) out.push(record);
    }
    return out;
  }

  /**
   * Rebuilds the instance from a snapshot and restarts the visits of its active states: their
   * handlers run again, as the same visits (their numbers do not change), then every armed
   * trigger is evaluated (a change made while the run was unloaded is seen then).
   */
  async resume(state: InstanceState): Promise<void> {
    if (state.status !== "running" || !hasStarted(state)) {
      throw new Error(`instance ${this.id} has ended: it cannot be resumed`);
    }
    for (const [key, count] of Object.entries(state.visits)) this.counts.set(key, count);
    await this.loadJobs();
    this.data.restore(state.stateData ?? []);
    this.options.onDataRestored?.();
    for (const record of readRecords(state.triggers)) this.records.set(record.state, record);
    this.cleanups.push(...readCleanups(state.cleanups));
    if (state.cancel) {
      this.cancelRecord = structuredClone(state.cancel);
      this.graceUntil = state.cancel.graceUntil;
    }
    Object.assign(this.reasons, state.reasons);
    for (const b of state.outputs ?? []) {
      this.baselines.set(callKey(b.state, b.visit), { ...b.entry });
    }
    // Its last step is recorded and its end was retrying cleanups (statewalker-fsm#150): it ends.
    if (!state.machine.path.length && !state.transition) {
      this.rememberVariables();
      return this.end(state.machine.event ?? "");
    }
    // A transition under way: the machine stands where it began; the states it already exited
    // get no visit (their exits are not run again).
    const transition = state.transition ? readTransition(state.transition) : undefined;
    const active = new Set(transition ? pathOf(transition) : state.machine.path);
    // Restored states are created (onStateCreate) but not entered: their visits start below.
    await this.fsm.restore({
      // At rest, a running machine always stands on a leaf.
      status: STATUS_LEAF,
      ...(state.machine.event !== undefined ? { event: state.machine.event } : {}),
      stack: (transition?.from ?? state.machine.path).map((key) => ({ key, data: {} })),
    });
    const states: FsmState[] = [];
    for (let s: FsmState | undefined = this.fsm.state; s; s = s.parent) states.unshift(s);
    this.rememberVariables();
    const visits = states
      .filter((fsmState) => active.has(fsmState.key))
      .map((fsmState) => {
        const chain = this.chains.get(fsmState) as ProcessState[];
        const info = this.stateInfo(fsmState, chain);
        return this.newVisit(fsmState, chain, info, this.counts.get(info.key) ?? 1);
      });
    if (transition) {
      this.transition = transition;
      return this.finishTransition(transition, visits);
    }
    for (const visit of visits) this.checkTimers(visit);
    this.options.onTimers?.();
    // Re-arming: an armed trigger keeps its record and cursor, and is evaluated once its visit's
    // handlers ran again (on the data they make so, not on what an unfinished visit left).
    for (const visit of visits) if (visit.record.armed) visit.trigger = this.triggerOf(visit);
    this.run(visits);
    // A cleanup a failed attempt left pending is tried again on load.
    await this.retryCleanups();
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
    // The form writes made so far are recorded before the step: a trigger may have seen one.
    await this.data.idle();
    if (!this.isLive(pending)) return false;
    const visit = pending.visit as Visit | undefined;
    let { event, facts } = pending;
    let source = pending.source;
    const timer = pending.timer;
    if (source === "timer" && timer) {
      const current = this.timersNow().find((t) => t.id === timer.id);
      this.firing.delete(timer.id);
      if (!current) return false;
      // Delivered: a composite that stays active never fires it again, after a reload too.
      if (visit && timerKind(timer) !== "ask") markDelivered(visit.record, timer.id);
      const fired = { timer: timer.id, fireAt: timer.fireAt, firedAt: pending.firedAt };
      const kind = timerKind(timer);
      if (kind === "ask") {
        // A deadline answers or expires its request: no step of its own.
        await this.data.expire(
          timer.armingState,
          deadlineRequest(timer),
          timer.event as "expire" | "default",
        );
        return true;
      }
      facts = { ...fired, ...facts };
      if (!isStateTransitionEnabled(this.fsm, event)) {
        const check: StepCheck = kind === "timeout" ? "timeout" : "events";
        const message =
          kind === "timeout"
            ? `${timer.armingState} timed out`
            : `no transition takes "${event}" from ${timer.armingState}`;
        facts = { check, message, ...fired };
        event = FAILED;
        source = "check";
      }
    }
    if (
      source === "check" &&
      event === CHILD_FAILED &&
      !isStateTransitionEnabled(this.fsm, event)
    ) {
      // Unrouted, a child's failure is the parent's failure.
      event = FAILED;
    }
    if (source === "trigger" && visit && event !== FAILED) {
      const problem =
        this.checkEvent(visit, event) ??
        (this.reaskEvents(visit).includes(event)
          ? undefined
          : ((await this.checkOutputs(visit, pending.assign)) ??
            (await this.checkCompositeOutputs(visit, event, pending.assign))));
      if (problem) {
        facts = { ...problem, proposed: event };
        event = FAILED;
        source = "check";
      }
    }
    // A timer fired now by an actor (fire-now) is a forced event.
    if (source === "timer" && pending.actor) source = "forced";
    // A timer of a composite state may leave it active: its visit may still commit.
    if (visit && (pending.source !== "timer" || visit.info.isLeaf)) visit.committed = true;
    // What the trigger assigns, in this commit (not when a step check refused its event).
    if (pending.assign && event === pending.event) {
      Object.assign(this.options.variables, structuredClone(pending.assign));
    }
    if (visit && pending.seen !== undefined) visit.record.seen = structuredClone(pending.seen);
    const from = this.activePath();
    // Worked out only when an active state has exit work: otherwise nothing is stored.
    const plan = this.hasExitWork(from)
      ? await planTransition(this.options.process.bundle.chart, from, this.fsm.event, event)
      : { ops: [], alive: true };
    // A terminate that began meanwhile unwinds the instance: this commit stops here.
    if (this.terminating) return false;
    const transition: TransitionRecord = {
      event,
      source,
      ...(facts ? { facts: structuredClone(facts) } : {}),
      ...(pending.actor ? { actor: structuredClone(pending.actor) } : {}),
      from,
      ops: plan.ops,
      done: 0,
    };
    // Stored before its first exit, when an exit has work: a run stopped during it finishes it
    // on resume. Without exit work nothing is stored: a run stopped before the step proposes it
    // again, as the run was before the commit.
    if (this.hasExitWork(exitsOf(transition))) {
      this.transition = transition;
      await this.options.onTransition?.(copyTransition(transition));
    }
    await this.applyTransition(transition, []);
    return true;
  }

  /** Whether any of the active `states` has exit work: an exit handler, or cleanups to run. */
  private hasExitWork(states: string[]): boolean {
    const exits = this.options.process.module.exits ?? {};
    for (const visit of this.visits.values()) {
      if (!visit.active || !states.includes(visit.info.key)) continue;
      if (typeof exits[visit.info.key] === "function") return true;
      if (pendingCleanups(this.cleanups, visit.info.key, visit.number).length) return true;
    }
    return false;
  }

  /**
   * Applies a transition: the machine dispatches its event (each exit runs the visit's exit and
   * moves the stored transition on; the states entered get new visits), then the step is
   * reported and the transition cleared. `kept`: visits a resume restored that stay active (their
   * handlers run again once the step is reported).
   */
  private async applyTransition(t: TransitionRecord, kept: Visit[]) {
    const { event, facts, source, actor, from } = t;
    const { alive, visits, started } = await this.dispatch(event);
    // Terminated during the dispatch: nothing more is reported.
    if (this.terminating) return;
    await this.armEntered(started);
    exitReasons(
      this.reasons,
      { from, to: this.activePath(), visits, ...(facts ? { facts } : {}) },
      Object.fromEntries(this.counts),
    );
    if (this.transition === t) this.transition = undefined;
    await this.options.onStep({
      event,
      visits,
      ...(facts ? { facts } : {}),
      source,
      from,
      to: this.activePath(),
      ...(actor ? { actor } : {}),
      ...this.commitRequest(),
    });
    this.variablesChanged();
    this.options.onTimers?.();
    this.run([...kept.filter((v) => v.active), ...started]);
    if (!alive) await this.end(event);
    else await this.retryCleanups();
  }

  /**
   * Finishes a transition a resumed snapshot holds, before anything else: an unwinding (a cancel
   * the chart did not handle, a terminate) goes on, or the event is dispatched again from where
   * the transition began (the states it already exited have no visit, so their exits do not run
   * again; the cleanups they did are marked done).
   */
  private async finishTransition(t: TransitionRecord, visits: Visit[]) {
    for (const visit of visits) this.checkTimers(visit);
    this.options.onTimers?.();
    if (t.end === "terminated") return this.terminate();
    if (t.end === "cancelled") return this.stop();
    if (isMove(t)) return this.applyMove(t, visits);
    await this.applyTransition(t, visits);
  }

  /**
   * The timers as the data says now: each active visit's `after`, `at` and `timeout` (from its
   * entry time and the variables), the earliest wake-up time of an armed trigger, the open
   * requests' deadlines and a cancel's grace period. Recomputed on each call, never stored.
   */
  timersNow(): Timer[] {
    if (this.ended) return [];
    const timers: Timer[] = [];
    for (const visit of this.visits.values()) {
      if (!visit.active) continue;
      const config = visit.chain[visit.chain.length - 1];
      const own = stateTimers(
        config,
        visit.record.enteredAt,
        this.options.variables,
        visit.info.isLeaf,
      ).timers;
      timers.push(...own.filter((t) => !isDelivered(visit.record, t.id)));
      if (visit.wakes.length && !visit.committed) {
        timers.push(triggerWakeTimer(visit.record, Math.min(...visit.wakes)));
      }
      if (visit.stepWaits.size) {
        const at = Math.min(...[...visit.stepWaits].map((w) => w.at));
        timers.push(stepWakeTimer(visit.info.key, at));
      }
    }
    timers.push(...requestTimers(this.data.live()));
    if (this.graceUntil !== undefined) {
      timers.push(graceTimer(this.options.process.bundle.chart.key, this.graceUntil));
    }
    return timers.sort(byFireAt);
  }

  /** The earliest `fireAt` of the timers not fired yet; undefined when there is none. */
  nextFireAt(): number | undefined {
    let next: number | undefined;
    for (const timer of this.timersNow()) {
      if (this.firing.has(timer.id)) continue;
      if (next === undefined || timer.fireAt < next) next = timer.fireAt;
    }
    return next;
  }

  /** The timers due at `now` and not fired yet, in firing order. */
  dueTimers(now: number): Timer[] {
    return this.timersNow().filter((t) => t.fireAt <= now && !this.firing.has(t.id));
  }

  /**
   * Fires a due timer: its event goes to the gate, as a proposal of its arming state's visit (held
   * while the run is paused); a timeout first aborts the visit's signal. A trigger's wake-up time
   * evaluates the trigger again. Until its firing commits, the timer is recomputed as due, so a
   * run stopped in between fires it again on load.
   */
  fire(timer: Timer, firedAt: number) {
    if (this.ended) return;
    const visit = [...this.visits.values()].find(
      (v) => v.active && v.info.key === timer.armingState,
    );
    if (!visit) return;
    if (timerKind(timer) === "trigger") {
      // Its evaluation computes its next wake-up times; until then it has none.
      visit.wakes = [];
      void this.evaluate(visit);
      return;
    }
    if (timerKind(timer) === "step") {
      for (const w of [...visit.stepWaits]) {
        if (w.at > firedAt) continue;
        visit.stepWaits.delete(w);
        w.wake("timeout");
      }
      this.options.onTimers?.();
      return;
    }
    this.firing.add(timer.id);
    if (timerKind(timer) === "cancel") {
      this.options.onGraceOver?.();
      return;
    }
    if (timerKind(timer) === "timeout") visit.controller.abort();
    this.options.gate.propose(this, {
      event: timer.event,
      source: "timer",
      visit,
      timer,
      firedAt,
    });
  }

  /**
   * When the visit's timeout is due but its alarm has not fired yet (the visit's code blocked the
   * thread), fires the instance's due timers now, in `fireAt` order: they go to the gate first, so
   * a proposal made after the deadline is dropped, as one made after the alarm is
   * (statewalker-fsm#113), and earlier timers still come before the timeout.
   */
  private fireOverdueTimeout(visit: Visit) {
    const id = timeoutTimerId(visit.info.key);
    const timer = this.timersNow().find((t) => t.id === id);
    if (!timer || this.firing.has(timer.id) || !visit.active || visit.committed) return;
    const now = this.options.now();
    if (timer.fireAt > now) return;
    for (const due of this.dueTimers(now)) {
      if (timerKind(due) !== "trigger" && timerKind(due) !== "step") this.fire(due, now);
    }
    this.options.onTimers?.();
  }

  /** The run commit the chart asked for since the last step, taken (commit-requests.ts). */
  private commitRequest(): { commit?: true } {
    return this.commits.take() ? { commit: true } : {};
  }

  /** Forgets the firings of a visit's timers (it exited). */
  private dropFirings(state: string) {
    for (const id of [...this.firing]) if (id.startsWith(`${state}/`)) this.firing.delete(id);
  }

  private async end(event: string) {
    if (this.ended) return;
    // Its cleanups left pending are tried until done or failed: the run still ends.
    await this.retryCleanups(true);
    this.ended = true;
    this.firing.clear();
    this.graceUntil = undefined;
    this.options.onTimers?.();
    const status = event === FAILED ? "failed" : this.cancelRecord ? "cancelled" : "completed";
    this.endStatus = status;
    await this.options.onEnd({ status, event, ...this.commitRequest() });
  }

  /**
   * Delivers a cancel (between commits): when the active path handles `cancel` (a transition
   * takes it, innermost state first), it commits like an event forced by `actor`; the instance
   * goes on, and ends `cancelled`. Resolves whether it was handled. A second cancel is ignored.
   */
  async offerCancel(actor?: Actor): Promise<boolean> {
    if (this.ended) return false;
    if (this.cancelRecord) return this.cancelRecord.handled;
    await this.fsm.whenIdle();
    const handled = isStateTransitionEnabled(this.fsm, CANCEL);
    this.cancelRecord = {
      ...(actor ? { actor } : {}),
      at: this.options.now(),
      handled,
      ...(this.graceUntil !== undefined ? { graceUntil: this.graceUntil } : {}),
    };
    await this.options.onCancel?.(structuredClone(this.cancelRecord));
    if (handled)
      await this.commit({ event: CANCEL, source: "forced", ...(actor ? { actor } : {}) });
    return handled;
  }

  /**
   * Stops a cancelled instance (between commits) whose chart did not handle `cancel`: its open
   * requests are withdrawn, its timers dropped, its active states unwind innermost first (their
   * exits run), and it ends `cancelled`. The unwinding is stored first: a run stopped during it
   * goes on with it on resume.
   */
  async stop(): Promise<void> {
    if (this.ended) return;
    this.cancelRecord ??= {
      at: this.options.now(),
      handled: false,
      ...(this.graceUntil !== undefined ? { graceUntil: this.graceUntil } : {}),
    };
    await this.data.withdraw();
    await this.fsm.whenIdle();
    await this.beginUnwinding(CANCEL, "cancelled");
    await this.fsm.shutdown(CANCEL);
    await this.fsm.whenIdle();
    this.transition = undefined;
    await this.end(CANCEL);
  }

  /** Stores the unwinding of every active state (unless one is already under way). */
  private async beginUnwinding(event: string, end: "cancelled" | "terminated") {
    if (this.transition?.end === end) return;
    // In the middle of a commit's exits, the path between them.
    const from = this.transition ? pathOf(this.transition) : this.activePath();
    if (!from.length) return;
    // A terminate is stored even without exit work: a reload must not resume the instance.
    if (end === "cancelled" && !this.hasExitWork(from)) return;
    this.transition = { event, source: "forced", from, ops: unwindingOps(from), done: 0, end };
    await this.options.onTransition?.(copyTransition(this.transition));
  }

  /**
   * Begins a terminate: no commit goes on from now, and the unwinding of every active state is
   * stored (a run stopped before its end goes on with it on resume). The engine begins the
   * terminate of every instance of the run before it unwinds any.
   */
  async beginTerminate(): Promise<void> {
    if (this.ended || this.terminating) return;
    this.terminating = true;
    // An exit in flight (a commit's) finishes first: the unwinding goes on from where it stopped.
    await this.exiting;
    await this.beginUnwinding(TERMINATE, "terminated");
  }

  /**
   * Terminates the instance: every active state unwinds, leaf first, running its exit handler and
   * cleanups like a `finally`; its state data and timers go, and it ends `terminated`. Does not
   * wait for the gate: a commit in progress is not reported (its remaining exits find their
   * visits gone).
   */
  async terminate(): Promise<void> {
    if (this.ended) return;
    await this.beginTerminate();
    this.ended = true;
    this.firing.clear();
    this.graceUntil = undefined;
    this.options.onTimers?.();
    // The deepest first: each visit's chain is its depth.
    const unwinding = [...this.visits.entries()].sort(
      ([, a], [, b]) => b.chain.length - a.chain.length,
    );
    for (const [state] of unwinding) await this.exit(state, true);
    for (const visit of this.visits.values()) {
      visit.active = false;
      visit.controller.abort();
    }
    this.visits.clear();
    // Its cleanups left pending are tried until done or failed: the run still ends.
    await this.retryCleanups(true);
    this.transition = undefined;
    this.endStatus = "terminated";
    await this.options.onEnd({ status: "terminated", event: TERMINATE, ...this.commitRequest() });
  }

  /**
   * The proposal that fires a pending timer now (fire-now, a forced event by `actor`): committed
   * at once by the gate, recorded as a forced step with the timer's facts. Throws a
   * {@link RunChangeError} when there is no such timer, or it is a cancel's grace period.
   */
  firingNow(timerId: string, actor: Actor, firedAt: number): PendingProposal {
    const timer = this.timersNow().find((t) => t.id === timerId && timerKind(t) !== "trigger");
    if (this.ended || !timer) {
      throw new RunChangeError(`instance ${this.id} has no pending timer "${timerId}"`);
    }
    if (timerKind(timer) === "cancel") {
      throw new RunChangeError(
        `"${timerId}" is a cancel's grace period: terminate the run instead`,
      );
    }
    const visit = [...this.visits.values()].find(
      (v) => v.active && v.info.key === timer.armingState,
    );
    if (timerKind(timer) === "timeout") visit?.controller.abort();
    return {
      event: timer.event,
      source: "timer",
      ...(visit ? { visit } : {}),
      timer,
      firedAt,
      actor,
    };
  }

  /**
   * Moves the token (between commits): the active path jumps to `path`, a path of the chart that
   * ends on a leaf, without an event. The states of the common prefix stay active with their
   * visits; the states left exit innermost first; the states entered get new visits. Recorded as
   * a step `moved` by `actor`. Throws a {@link RunChangeError}, changing nothing, when `path` is
   * not a path of the chart.
   */
  async move(path: string[], actor: Actor): Promise<void> {
    if (this.ended || this.terminating) {
      throw new RunChangeError(`instance ${this.id} has ended: it cannot be moved`);
    }
    await this.fsm.whenIdle();
    this.checkPath(path);
    const from = this.activePath();
    const transition: TransitionRecord = {
      event: "",
      source: "moved",
      actor: structuredClone(actor),
      from,
      ops: moveOps(from, path),
      done: 0,
    };
    // Stored before its first exit, when an exit has work, as a commit's transition is: a run
    // stopped during it finishes the move on resume (statewalker-fsm#151).
    if (this.hasExitWork(exitsOf(transition))) {
      this.transition = transition;
      await this.options.onTransition?.(copyTransition(transition));
    }
    await this.applyMove(transition, []);
  }

  /**
   * Applies a move: the states it leaves exit, leaf first (each moves the stored transition on),
   * the machine is rebuilt on its target, the states of the shared path keep their visits and the
   * others get new ones; then the step `moved` is reported and the transition cleared.
   * `restored`: the visits a resume restored (those kept run their handlers again).
   */
  private async applyMove(t: TransitionRecord, restored: Visit[]) {
    const path = moveTarget(t);
    const common = t.from.length - exitsOf(t).length;
    const old: FsmState[] = [];
    for (let s: FsmState | undefined = this.fsm.state; s; s = s.parent) old.unshift(s);
    // A resumed move's states already exited have no visit: their exits do not run again.
    for (let i = old.length - 1; i >= common; i--) await this.exit(old[i]);
    // Terminated during the exits: the terminate unwinds the rest.
    if (this.terminating) return;
    const kept = old.slice(0, common).map((s) => this.visits.get(s) as Visit);
    for (const s of old.slice(0, common)) this.visits.delete(s);
    // The machine is rebuilt on the new path (FsmProcess.restore runs no exits and no entries):
    // kept visits are re-keyed to the new states, entered ones start below. No event, as the
    // history folds a step with event "".
    await this.fsm.restore({
      status: STATUS_LEAF,
      stack: path.map((key) => ({ key, data: {} })),
    });
    const states: FsmState[] = [];
    for (let s: FsmState | undefined = this.fsm.state; s; s = s.parent) states.unshift(s);
    const visits: Record<string, number> = {};
    const started: Visit[] = [];
    this.entering = { visits, started };
    try {
      states.forEach((state, i) => {
        if (i < common) this.visits.set(state, kept[i]);
        else this.enter(state, this.chains.get(state) as ProcessState[]);
      });
    } finally {
      this.entering = undefined;
    }
    await this.armEntered(started);
    if (this.transition === t) this.transition = undefined;
    await this.options.onStep({
      event: "",
      visits,
      source: "moved",
      from: t.from,
      to: this.activePath(),
      ...(t.actor ? { actor: t.actor } : {}),
      ...this.commitRequest(),
    });
    this.run([...kept.filter((v) => restored.includes(v)), ...started]);
    // A cleanup a failed attempt left pending is retried after the step, as after a commit's.
    await this.retryCleanups();
  }

  /** Throws unless `path` is a path of the chart, from its root down to a leaf. */
  private checkPath(path: string[]) {
    const chart = this.options.process.bundle.chart;
    const fail = (why: string): never => {
      throw new RunChangeError(`cannot move ${this.id} to [${path.join(", ")}]: ${why}`);
    };
    if (!path.length) fail("the path is empty");
    if (path[0] !== chart.key) fail(`it does not start at the root state ${chart.key}`);
    let config: ProcessState = chart;
    for (const key of path.slice(1)) {
      const next = config.states?.find((s) => s.key === key);
      if (!next) fail(`${key} is not a state of ${config.key}`);
      config = next as ProcessState;
    }
    if (!isLeaf(config)) fail(`${config.key} is not a leaf`);
  }

  /**
   * Edits the instance's data (between commits): variables set and removed, files written
   * (`content`) or removed (`null`). Resolves the variables and files it changed.
   */
  async edit(changes: {
    variables?: { set?: Record<string, unknown>; unset?: string[] };
    files?: Record<string, string | null>;
  }): Promise<{ files: string[] }> {
    if (this.ended) throw new RunChangeError(`instance ${this.id} has ended: it cannot be edited`);
    for (const path of Object.keys(changes.files ?? {})) {
      try {
        dataPath(path);
      } catch (error) {
        throw new RunChangeError((error as Error).message);
      }
    }
    // Files first: each write is recorded as it happens, and the variables changed after them
    // travel on the edit's own entry.
    const files: string[] = [];
    for (const [path, content] of Object.entries(changes.files ?? {})) {
      if (content === null) await this.files.remove(path);
      else await this.files.write(path, content);
      files.push(path);
    }
    const variables = this.options.variables;
    for (const [key, value] of Object.entries(changes.variables?.set ?? {})) {
      variables[key] = structuredClone(value);
    }
    for (const key of changes.variables?.unset ?? []) delete variables[key];
    this.variablesChanged();
    return { files };
  }

  /** Arms the grace period of a cancel: its end, a `cancel` timer of the root state. */
  armGrace(fireAt: number) {
    this.graceUntil = fireAt;
    if (this.cancelRecord) this.cancelRecord.graceUntil = fireAt;
    this.options.onTimers?.();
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
    if (this.ended || this.terminating) return;
    const info = this.stateInfo(state, chain);
    const number = (this.counts.get(info.key) ?? 0) + 1;
    this.counts.set(info.key, number);
    this.records.set(info.key, newRecord(info.key, number, this.options.now()));
    const visit = this.newVisit(state, chain, info, number);
    const problems = this.timerProblemsOf(visit);
    if (problems.length) visit.timerProblems = problems;
    this.options.onTimers?.();
    if (this.entering) {
      this.entering.visits[info.key] = number;
      this.entering.started.push(visit);
    } else {
      this.run([visit]);
    }
  }

  private newVisit(state: FsmState, chain: ProcessState[], info: StateInfo, number: number) {
    let record = this.records.get(info.key);
    if (!record || record.visit !== number) {
      // A snapshot without its record: its entry time is not known, so it is now.
      record = newRecord(info.key, number, this.options.now());
      this.records.set(info.key, record);
    }
    const visit: Visit = {
      record,
      ready: false,
      wakes: [],
      stepWaits: new Set(),
      info,
      number,
      active: true,
      committed: false,
      controller: new AbortController(),
      chain,
    };
    this.visits.set(state, visit);
    return visit;
  }

  /**
   * Exits a state's visit. Once a terminate began, only its unwinding exits (`unwinding`): a
   * commit under way exits nothing more.
   */
  private async exit(state: FsmState, unwinding = false) {
    if (this.terminating && !unwinding) return;
    const exiting = this.exitVisit(state);
    this.exiting = exiting;
    try {
      await exiting;
    } finally {
      if (this.exiting === exiting) this.exiting = undefined;
    }
  }

  private async exitVisit(state: FsmState) {
    const visit = this.visits.get(state);
    if (!visit) return;
    this.visits.delete(state);
    visit.active = false;
    if (this.records.get(visit.info.key) === visit.record) this.records.delete(visit.info.key);
    this.dropFirings(visit.info.key);
    this.options.onTimers?.();
    visit.controller.abort();
    this.options.onVisitEnd?.({ state: visit.info.key, visit: visit.number });
    // Its pending jobs are cancelled: their executors aborted, late outcomes dropped.
    await this.jobTable?.cancelVisit(visit.info.key, visit.number);
    await this.data.end(visit.info.key, visit.number);
    visit.cleaning = true;
    try {
      await this.runExits(visit);
    } finally {
      visit.cleaning = false;
    }
    this.commits.exited(visit.chain[visit.chain.length - 1]);
    // The stored transition moves on: this exit is done (a checkpoint follows).
    const t = this.transition;
    if (t && exitsOf(t)[t.done] === visit.info.key) {
      t.done++;
      await this.options.onTransition?.(copyTransition(t));
    }
  }

  /**
   * Runs what a visit's exit runs (exits.ts): its state's exit handler, then the cleanups it
   * recorded, newest first, each reported done once it ran. A failure is logged; the rest still
   * run. The visit's records are gone after.
   */
  private async runExits(visit: Visit) {
    await this.reporting;
    const { key } = visit.info;
    const ctx = exitContext(this.context(visit));
    const { module } = this.options.process;
    const handler = module.exits?.[key];
    if (typeof handler === "function") {
      const attempt = attemptContext(ctx, `the exit handler of ${key}`);
      try {
        await withDeadline(
          () => handler(attempt.ctx),
          this.exitTimeout,
          `the exit handler of ${key}`,
        );
        this.variablesChanged();
      } catch (error) {
        // A hung one goes on in the background, ignored: the exit goes on (statewalker-fsm#150).
        const message =
          error instanceof DeadlineError
            ? "an exit handler missed its deadline"
            : "an exit handler failed";
        this.options.log(visit.info.path, message, { error: String(error) });
      } finally {
        attempt.close();
      }
    }
    for (const record of pendingCleanups(this.cleanups, key, visit.number)) {
      await this.tryCleanup(record, ctx, visit.info.path);
    }
    this.dropDoneCleanups();
  }

  /**
   * Runs one cleanup once: done when it ran; otherwise it stays pending with its attempt counted,
   * and is `failed` after the last one (exit-records.ts). Either way it is recorded.
   */
  private async tryCleanup(record: CleanupRecord, ctx: ExitContext, path: string[]) {
    const what = `the cleanup ${record.key}`;
    const attempt = attemptContext(ctx, what);
    try {
      // An attempt that misses its deadline is a failed one (statewalker-fsm#150).
      await withDeadline(
        () => runCleanup(record, this.options.process.module, attempt.ctx),
        this.exitTimeout,
        what,
      );
      this.variablesChanged();
      await this.recordCleanup({ ...record, done: true });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.options.log(path, "a cleanup failed", { error: `${record.key}: ${message}` });
      await this.recordCleanup(failedAttempt(record, message));
    } finally {
      attempt.close();
    }
  }

  /** The deadline of each exit handler and cleanup attempt (statewalker-fsm#150). */
  private get exitTimeout(): number {
    return this.options.exitTimeout ?? Number.POSITIVE_INFINITY;
  }

  /** The records of exited visits that are done are gone; pending and failed ones stay. */
  private dropDoneCleanups() {
    const active = new Set(
      [...this.visits.values()].filter((v) => v.active).map((v) => callKey(v.info.key, v.number)),
    );
    const kept = keptCleanups(this.cleanups, (state, visit) => active.has(callKey(state, visit)));
    this.cleanups.splice(0, this.cleanups.length, ...kept);
  }

  /** The cleanups of exited visits still to run (a failed attempt left them pending). */
  private retriable(): CleanupRecord[] {
    const active = new Set(
      [...this.visits.values()].filter((v) => v.active).map((v) => callKey(v.info.key, v.number)),
    );
    return this.cleanups
      .filter((r) => !isSettled(r) && !active.has(callKey(r.state, r.visit)))
      .reverse();
  }

  /**
   * Retries, once each, the cleanups a failed attempt left pending (after a step, on load). With
   * `untilSettled` (the instance ends), until each is done or failed: an end leaves none pending.
   */
  private retryCleanups(untilSettled = false): Promise<void> {
    const next = this.retrying.then(async () => {
      do {
        const records = this.retriable();
        if (!records.length) break;
        for (const record of records) {
          const info = this.stateInfoOf(record.state);
          await this.tryCleanup(record, this.retryContext(info, record.visit), info.path);
        }
        this.dropDoneCleanups();
      } while (untilSettled);
    });
    this.retrying = next.catch(() => {});
    return next;
  }

  /** A state's info by its key, from the chart (its visit may have ended long ago). */
  private stateInfoOf(key: string): StateInfo {
    const chart = this.options.process.bundle.chart;
    const find = (chain: ProcessState[]): ProcessState[] | undefined => {
      const config = chain[chain.length - 1];
      if (config.key === key) return chain;
      for (const child of config.states ?? []) {
        const found = find([...chain, child]);
        if (found) return found;
      }
      return undefined;
    };
    const chain = find([chart]) ?? [chart, { key }];
    const config = chain[chain.length - 1];
    return {
      key,
      path: chain.map((c) => c.key),
      events: (config.events ?? {}) as Record<string, ChartEvent>,
      isLeaf: isLeaf(config),
    };
  }

  /** Opens a form the visit's state declares (`spec`, its chart entry or a copy with its texts). */
  private openForm(
    visit: Visit,
    id: string,
    spec: AskSpec | undefined,
    overrides?: Parameters<StateContext["form"]>[1],
  ) {
    if (!spec) {
      const message = `${visit.info.key} opens the form "${id}", which it does not declare in its asks`;
      this.fail(visit, "ask", message);
      throw new Error(message);
    }
    const problem = formToProblem(id, spec, overrides, ACTOR_KINDS);
    if (problem) {
      const message = `${visit.info.key}: ${problem}`;
      this.fail(visit, "ask", message);
      throw new Error(message);
    }
    if (!visit.active) throw new Error(`${visit.info.key} exited`);
    const ms = parseDuration(spec.deadline);
    return this.data.open(visit.info.key, visit.number, id, spec, overrides, ms);
  }

  /** The exit context of a retry: the visit has exited; its cleanup may still write. */
  private retryContext(info: StateInfo, visit: number): ExitContext {
    return {
      state: info,
      visit,
      files: this.files,
      variables: this.options.variables,
      item: this.options.item,
      shared: {
        read: (path) => this.options.shared.read(path),
        write: async (path, content, options) => {
          const version = await this.options.shared.write(path, content, options);
          this.variablesChanged();
          return version;
        },
      },
      log: (message, data) => this.options.log(info.path, message, data),
      now: () => this.options.now(),
    };
  }

  /** Stores a cleanup record (new, changed or done) and reports it, in order; awaits the report. */
  private recordCleanup(record: CleanupRecord): Promise<void> {
    if (!putCleanup(this.cleanups, record)) return this.reporting;
    const copy = structuredClone(record);
    const next = this.reporting.then(() => this.options.onCleanup?.(copy));
    this.reporting = next.catch((error) => {
      this.options.log([this.id], "a cleanup record was not stored", { error: String(error) });
    });
    return this.reporting;
  }

  private context(visit: Visit): StateContext {
    // Code still running once its visit exited (but for its cleanups) writes nothing more.
    const open = () => {
      if (!visit.cleaning && (this.ended || !visit.active)) {
        throw new Error(`${visit.info.key} exited: it writes nothing more`);
      }
    };
    const files: StateFiles = {
      ...this.files,
      write: async (path, content) => {
        open();
        return this.files.write(path, content);
      },
      remove: async (path) => {
        open();
        return this.files.remove(path);
      },
      removeFolder: async (path) => {
        open();
        return this.files.removeFolder(path);
      },
    };
    const shared: SharedData = {
      read: (path) => this.options.shared.read(path),
      write: async (path, content, options) => {
        open();
        const version = await this.options.shared.write(path, content, options);
        // The engine tells every instance of the run (shared:); here, the variables changed.
        this.variablesChanged();
        return version;
      },
    };
    const stepHost = this.stepHost(visit);
    const ctx: StateContext = {
      state: visit.info,
      visit: visit.number,
      ...visitReason(this.reasons[visit.info.key], visit.number),
      files,
      variables: this.options.variables,
      item: this.options.item,
      shared,
      spawn: (key, request) => {
        const job = spawnJob(request);
        if (visit.active && this.jobTable && !this.jobTable.has(key, job)) {
          checkJobKey(key);
          try {
            const ref = { state: visit.info.key, visit: visit.number };
            this.options.checkSpawn?.(ref, job.input, key);
          } catch (error) {
            if (error instanceof SpawnError) this.fail(visit, "spawn", error.message);
            throw error;
          }
        }
        return this.requestJob(visit, key, job);
      },
      show: (key, content) => {
        checkedBlocks(content);
        if (!visit.active) return;
        this.data.show(visit.info.key, visit.number, key, content);
      },
      form: (id, overrides) => {
        const config = visit.chain[visit.chain.length - 1];
        return this.openForm(visit, id, config.asks?.[id], overrides);
      },
      action: (name, options = {}) => {
        if (!visit.active) throw new Error(`${visit.info.key} exited`);
        const label = options.label ?? name;
        return this.data.offer(visit.info.key, visit.number, name, label, options.on ?? "actions");
      },
      job: (key, request) => this.requestJob(visit, key, request),
      step: this.stepApi(stepHost),
      onExit: (key, kind, params) => {
        if (this.ended || !visit.active) throw new Error(`${visit.info.key} exited`);
        void this.recordCleanup(newCleanup(visit.info.key, visit.number, key, kind, params));
      },
      log: (message, data) => this.options.log(visit.info.path, message, data),
      now: () => this.options.now(),
    };
    // What a loader that runs handlers elsewhere ships with each call (worker-loader.ts), and
    // the step host it serves their steps through (step-host.ts).
    return Object.assign(ctx, {
      [STEP_HOST]: stepHost,
      [CONTEXT_DATA]: () =>
        contextData(
          this.data,
          visit.info.key,
          visit.number,
          visit.chain[visit.chain.length - 1].asks,
          this.jobTable?.recorded(),
        ),
    });
  }

  /** Its step journal, loaded once. */
  private steps(): Promise<StepJournal> {
    this.stepJournal ??= loadStepJournal(this.options.files, this.options.run, this.id);
    return this.stepJournal;
  }

  /**
   * The step host of a visit's handler (statewalker/statewalker-root#884): the visit's records in
   * the instance's step journal, the engine's clock, waits on the visit's `step` timer. Its waits
   * end once the visit exits or times out (its controller aborts). It counts the handler's step
   * calls in flight: the handler rests while it has calls in flight and every one only waits
   * (steps may run in parallel, Promise.all). A handler in another isolate is served through it
   * (step-host.ts, statewalker/statewalker-fsm#474).
   */
  private stepHost(visit: Visit): StepHost {
    const signal = visit.controller.signal;
    let calls = 0;
    let waits = 0;
    let resting = false;
    const listeners = new Set<(resting: boolean) => void>();
    const update = () => {
      const now = calls > 0 && waits >= calls;
      if (now === resting) return;
      this.restingSteps += now ? 1 : -1;
      resting = now;
      for (const listener of listeners) listener(now);
    };
    const unrest = (waiter: StepWaiter) => {
      if (waiter.rest) waits--;
      waiter.rest = false;
      update();
    };
    const wait = (at: number, type: string | undefined, rest = false): StepWait => {
      let waiter!: StepWaiter;
      const promise = new Promise<"timeout" | "event">((resolve, reject) => {
        const done = () => {
          signal.removeEventListener("abort", aborted);
          unrest(waiter);
        };
        const aborted = () => {
          visit.stepWaits.delete(waiter);
          done();
          reject(signal.reason ?? new Error(`${visit.info.key} exited`));
        };
        waiter = {
          at,
          type,
          rest,
          wake: (why) => {
            done();
            resolve(why);
          },
        };
        if (signal.aborted) return aborted();
        signal.addEventListener("abort", aborted, { once: true });
        visit.stepWaits.add(waiter);
        if (rest) waits++;
        update();
      });
      this.options.onTimers?.();
      return {
        promise,
        cancel: () => {
          if (!visit.stepWaits.delete(waiter)) return;
          unrest(waiter);
          this.options.onTimers?.();
        },
      };
    };
    return {
      store: async () => (await this.steps()).store(visit.info.key, visit.number),
      now: () => this.options.now(),
      wait,
      signal,
      begin: () => {
        calls++;
        update();
      },
      end: () => {
        calls--;
        update();
      },
      resting: () => resting,
      onRest: (listener) => {
        listeners.add(listener);
        return () => listeners.delete(listener);
      },
    };
  }

  /** The step API of a visit's handler, in the engine's isolate, over its step host. */
  private stepApi(host: StepHost): WorkflowStep {
    let inner: Promise<WorkflowStep> | undefined;
    const step = () =>
      (inner ??= host
        .store()
        .then((store) =>
          createWorkflowStep({ store, now: host.now, signal: host.signal, wait: host.wait }),
        ));
    /** A step call, counted in flight until it settles. */
    const call = async <T>(run: (s: WorkflowStep) => Promise<T>): Promise<T> => {
      host.begin();
      try {
        return await run(await step());
      } finally {
        host.end();
      }
    };
    return {
      do: ((...args: unknown[]) =>
        call((s) =>
          (s.do as (...a: unknown[]) => Promise<unknown>)(...args),
        )) as WorkflowStep["do"],
      sleep: (name, duration) => call((s) => s.sleep(name, duration)),
      sleepUntil: (name, timestamp) => call((s) => s.sleepUntil(name, timestamp)),
      waitForEvent: ((name: string, options: { type: string }) =>
        call((s) => s.waitForEvent(name, options))) as WorkflowStep["waitForEvent"],
    };
  }

  /**
   * Sends an event to the step API of the instance's handlers (`step.waitForEvent`): buffered in
   * its step journal until a wait of its type takes it, oldest first; one waiting now wakes.
   */
  async sendEvent(event: { type: string; payload: unknown }): Promise<void> {
    const journal = await this.steps();
    const stored: StoredEvent = {
      type: event.type,
      payload: structuredClone(event.payload),
      timestamp: this.options.now(),
    };
    await journal.send(stored);
    for (const visit of this.visits.values()) {
      for (const w of visit.stepWaits) {
        if (w.type !== event.type) continue;
        visit.stepWaits.delete(w);
        w.wake("event");
        this.options.onTimers?.();
        return;
      }
    }
  }

  /** The step events a visit's handlers logged (`subscribe()`'s step events). */
  async stepLog(state: string, visit: number) {
    return (await this.steps()).log(state, visit);
  }

  /** Loads its job records (recovering interrupted ones): `job` is synchronous after it. */
  private async loadJobs() {
    this.jobTable ??= await Jobs.load({
      files: this.options.files,
      run: this.options.run,
      instance: this.id,
      executors: {
        ...this.options.executors,
        ...(this.options.agents ? { [AGENT_JOB]: this.agentExecutor() } : {}),
      },
      now: () => this.options.now(),
      onChange: (key) => {
        this.spawnFailed(key);
        this.changed([jobKey(key)]);
      },
      onRecord: (record) => this.options.onJob?.(record),
    });
  }

  /** The instance's job table (loaded once it started or resumed). */
  get jobs(): Jobs | undefined {
    return this.jobTable;
  }

  /** A visit's request of a job (`ctx.job`). */
  private requestJob(visit: Visit, key: string, request: JobRequest): JobView {
    const jobs = this.jobTable;
    if (!jobs) throw new Error(`instance ${this.id} has not started`);
    if (!visit.active) {
      // A handler still running once its visit exited starts nothing; it reads what is recorded.
      return jobs.get(key) ?? { status: "cancelled" };
    }
    return jobs.job(key, request, { state: visit.info.key, visit: visit.number });
  }

  /**
   * A spawn job that failed never gave a child (a child's end is its outcome): the store refused
   * its record, or the child could not be created. Its spawning visit fails with the error, as a
   * refused spawn does, instead of waiting for a child that never comes (statewalker-fsm#216).
   */
  private spawnFailed(key: string) {
    const jobs = this.jobTable;
    if (jobs?.get(key)?.status !== "failed") return;
    const record = jobs.record(key);
    if (record?.kind !== SPAWN_JOB) return;
    for (const visit of this.visits.values()) {
      if (visit.info.key === record.by.state && visit.number === record.by.visit) {
        this.fail(visit, "spawn", `the spawn "${key}" failed: ${record.error ?? "unknown error"}`);
      }
    }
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

  private propose(visit: Visit, proposal: Proposal, source: "trigger" | "check", seen?: unknown) {
    this.fireOverdueTimeout(visit);
    this.options.gate.propose(this, {
      event: proposal.event,
      ...(proposal.facts ? { facts: proposal.facts } : {}),
      ...(proposal.assign ? { assign: proposal.assign } : {}),
      ...(seen !== undefined ? { seen } : {}),
      source,
      visit,
    });
  }

  /** The variables' JSON as the triggers saw them last. */
  private rememberVariables() {
    this.seenVariables.clear();
    for (const [k, v] of Object.entries(this.options.variables)) {
      this.seenVariables.set(k, JSON.stringify(v));
    }
  }

  /** Tells the triggers which variables changed since they last saw them (handlers set them). */
  private variablesChanged() {
    const keys: DataKey[] = [];
    const vars = this.options.variables;
    for (const [k, v] of Object.entries(vars)) {
      const json = JSON.stringify(v);
      if (this.seenVariables.get(k) !== json) {
        this.seenVariables.set(k, json);
        keys.push(varKey(k));
      }
    }
    for (const k of [...this.seenVariables.keys()]) {
      if (!(k in vars)) {
        this.seenVariables.delete(k);
        keys.push(varKey(k));
      }
    }
    if (keys.length) this.changed(keys);
  }

  /** A write: the keys it changed, and the variables changed along with it. */
  private written(keys: DataKey[]) {
    this.variablesChanged();
    this.changed(keys);
  }

  /**
   * Data the triggers watch changed (a write the engine made, or was told of): the armed triggers
   * whose watches it affects are evaluated, and the timers recomputed.
   */
  changed(keys: DataKey[]) {
    if (this.ended || !keys.length) return;
    for (const visit of this.visits.values()) {
      if (keys.some((k) => kindOf(k) === "var")) {
        const problems = this.timerProblemsOf(visit);
        if (problems.length) this.fail(visit, "timer", problems.join("; "));
      }
      visit.snapshot?.changed(keys);
      const trigger = visit.trigger;
      if (!trigger || !visit.active || visit.committed) continue;
      if (trigger.watch.some((w) => keys.some((k) => affects(k, w)))) {
        void this.evaluate(visit, true);
      }
    }
    this.options.onTimers?.();
  }

  /** Writes from outside the engine (a host's watcher): `notify(keys)`. */
  notify(keys: DataKey[]) {
    const kinds = keys.map(kindOf);
    if (kinds.includes("var")) this.variablesChanged();
    this.changed(keys);
  }

  /** Why the visit's timers cannot be computed (an `at` variable that is not a time). */
  private timerProblemsOf(visit: Visit): string[] {
    const config = visit.chain[visit.chain.length - 1];
    return stateTimers(config, visit.record.enteredAt, this.options.variables, visit.info.isLeaf)
      .problems;
  }

  /** After a resume: a visit whose timers cannot be computed fails. */
  private checkTimers(visit: Visit) {
    const problems = this.timerProblemsOf(visit);
    if (problems.length) visit.timerProblems = problems;
  }

  /** The leaf's trigger, if it has one. */
  private triggerOf(visit: Visit): LoadedTrigger | undefined {
    if (!visit.info.isLeaf) return undefined;
    const exported = this.options.process.module.triggers[visit.info.key];
    if (exported) {
      // A trigger form leaf that routes `reask` back to itself is asked again by the engine.
      const reask = this.triggerReask(visit);
      return reask ? withTriggerReask(exported, reask) : exported;
    }
    // A leaf with an events table and no trigger export: the built-in table trigger, evaluated
    // here, in the host engine (table-trigger.ts).
    const config = visit.chain[visit.chain.length - 1];
    const table = bundleTable(this.options.process.bundle, config);
    if (table === undefined) return undefined;
    return tableTrigger(table, this.jobOrigin, this.readSharedText);
  }

  /** Who requested a job, of what kind, with what input: a table's `children` (table-trigger.ts). */
  private jobOrigin = (key: string) => {
    const record = this.jobTable?.record(key);
    return record ? { kind: record.kind, by: record.by, input: record.input } : undefined;
  };

  /** The text of a file of the run's shared data, for a table's `shared["<path>"]`. */
  private readSharedText = async (path: string) => {
    try {
      return (await this.options.shared.read(path.replace(/^\/+/, "")))?.content;
    } catch {
      return undefined;
    }
  };

  /**
   * What a table leaf without a handler does on entry (event-tables.ts): opens its forms, their
   * texts and defaults evaluated now; writes its declared files; spawns one child per item. Each
   * step is idempotent, so a resumed visit does it again: a form this visit opened is returned as
   * it is, a file already holding its content is not written, a spawn is created once per key.
   */
  private async tableEntry(visit: Visit, ctx: StateContext, config: ProcessState) {
    const compiled = bundleEntry(this.options.process.bundle, config);
    // A table leaf whose table does not compile fails by its trigger; a trigger leaf's entry
    // that does not compile fails the visit here, before it opens a form with raw `${}` texts.
    if (typeof compiled === "string" && !config.table) return this.fail(visit, "error", compiled);
    const table = typeof compiled === "object" ? compiled : undefined;
    const entry = table?.entry;
    let plan: ReturnType<typeof evaluateEntry> | undefined;
    if (table && entry && (entry.forms.length || entry.spawn || entry.writes.length)) {
      plan = await this.entryPlan(visit, table);
      if (plan.problems.length) {
        return this.fail(
          visit,
          "error",
          `the entry of ${visit.info.key} failed: ${plan.problems.join("; ")}`,
        );
      }
    }
    // A re-asked visit (its counter counts the askings that satisfied no rule): each form it asks
    // again names why, unless its message shows `state.reason` itself. A trigger leaf's forms
    // name the reason of every revisit (how its previous visit ended: its trigger's or the
    // engine's re-ask's `facts.reason`).
    const reask = table?.reask;
    const reasked = config.table
      ? reask && Number(this.options.variables[reask.counter] ?? 0) > 0
        ? this.reasons[visit.info.key]
        : undefined
      : visit.number > 1
        ? this.reasons[visit.info.key] || undefined
        : undefined;
    for (const [id, spec] of Object.entries(config.asks ?? {})) {
      if (!visit.active) return;
      const form = plan?.forms.find((f) => f.id === id);
      const why =
        reasked &&
        (!config.table || reask?.forms.includes(id)) &&
        !/\bstate\s*\.\s*reason\b/.test(spec.message ?? "")
          ? reasked
          : undefined;
      if (!form && why === undefined) {
        ctx.form(id);
        continue;
      }
      if (!form) {
        this.openForm(visit, id, spec, {
          message: spec.message ? `${spec.message}\n\n${why}` : (why as string),
        });
        continue;
      }
      const opened: AskSpec = structuredClone(spec);
      const props = opened.schema?.properties;
      for (const [field, text] of Object.entries(form.fields)) {
        if (props?.[field]) (props[field] as { description?: string }).description = text;
      }
      const defaults = form.defaults ? { ...(spec.default ?? {}), ...form.defaults } : undefined;
      const message = form.message ?? spec.message;
      this.openForm(visit, id, opened, {
        ...(why !== undefined
          ? { message: message ? `${message}\n\n${why}` : why }
          : form.message !== undefined
            ? { message: form.message }
            : {}),
        ...(defaults ? { default: defaults } : {}),
      });
    }
    if (!plan) return;
    for (const write of plan.writes) {
      if (!visit.active) return;
      if (write.shared) {
        const now = await ctx.shared.read(write.path);
        if (now?.content === write.content) continue;
        await ctx.shared.write(write.path, write.content, now ? { version: now.version } : {});
        continue;
      }
      if (!declaredFileOf(visit.info.outputs?.files ?? [], write.path)) {
        const declared = (visit.info.outputs?.files ?? []).map((f) => f.path).join(", ");
        return this.fail(
          visit,
          "error",
          `${visit.info.key} writes "${write.path}", which is not a declared output file (declared: ${declared || "none"})`,
        );
      }
      if ((await ctx.files.read(write.path)) === write.content) continue;
      await ctx.files.write(write.path, write.content);
    }
    for (const spawn of plan.spawns) {
      if (!visit.active) return;
      try {
        ctx.spawn(spawn.key, { process: spawn.process, parameters: spawn.parameters });
      } catch (error) {
        if (visit.active) {
          this.fail(visit, "spawn", `${spawn.key}: ${(error as Error)?.message ?? error}`);
        }
        return;
      }
    }
    if (plan.into && visit.active) {
      // The keys of every child this visit spawned: a resumed visit keeps the ones it made before.
      const keys: string[] = [];
      for (const key of this.jobTable?.keys() ?? []) {
        const record = this.jobTable?.record(key);
        if (record?.kind !== SPAWN_JOB) continue;
        if (record.by.state === visit.info.key && record.by.visit === visit.number) keys.push(key);
      }
      for (const s of plan.spawns) if (!keys.includes(s.key)) keys.push(s.key);
      this.options.variables[plan.into] = keys;
      this.variablesChanged();
    }
  }

  /** A table leaf's entry, evaluated over the visit's data as it is now. */
  private async entryPlan(visit: Visit, table: CompiledTable) {
    const reason = this.reasons[visit.info.key];
    const input = await triggerInput(entryWatch(table), this.triggerData(visit), {
      now: this.options.now(),
      // `state.reason` reads in a trigger leaf's form texts too.
      state: { ...this.triggerState(visit), ...(reason !== undefined ? { reason } : {}) },
      init: true,
    });
    const data = tableData(table, input, this.jobOrigin, { children: true });
    return evaluateWithShared(data, this.readSharedText, (d) => evaluateEntry(table, d));
  }

  /**
   * Arms the triggers of the leaves a dispatch entered, before its step is recorded, so the
   * step's entry carries their records: armed, with a subscription's first cursor (the data as
   * the visit found it). They are evaluated once the visits' handlers finished.
   */
  private async armEntered(visits: Visit[]) {
    for (const visit of visits) {
      const trigger = this.triggerOf(visit);
      if (!trigger || visit.record.armed) continue;
      visit.trigger = trigger;
      try {
        if (trigger.problem) throw new Error(trigger.problem);
        if (trigger.kind === "subscribe") {
          const input = await this.inputOf(visit, trigger, true);
          visit.record.seen = structuredClone((await trigger.evaluate(input)).seen);
        }
        visit.record.armed = true;
      } catch (error) {
        visit.trigger = undefined;
        if (isStepBudgetError(error)) visit.armBudget = error;
        else visit.armProblem = `the trigger failed: ${(error as Error)?.message ?? error}`;
      }
    }
  }

  /**
   * What a trigger reads as `state:`: the visit's entry time, number and key, and for a table
   * leaf its reason (`state.reason`): why it was entered, or how its previous visit ended.
   */
  private triggerState(visit: Visit): Record<string, unknown> {
    const reason = this.reasons[visit.info.key];
    const table = visit.chain[visit.chain.length - 1]?.table;
    return {
      enteredAt: visit.record.enteredAt,
      visit: visit.number,
      key: visit.info.key,
      ...(table && reason !== undefined ? { reason } : {}),
    };
  }

  /**
   * A form leaf's re-ask (event-tables.ts, `reask`): the event that enters it again, and the
   * rounds' exhaustion. Neither ends the visit's work, so its outputs are not checked.
   */
  private reaskEvents(visit: Visit): string[] {
    const trigger = this.triggerReask(visit);
    if (trigger) {
      return [trigger.event, ...(trigger.rounds ? [trigger.rounds.onExhausted] : [])];
    }
    const compiled = bundleTable(this.options.process.bundle, visit.chain[visit.chain.length - 1]);
    if (typeof compiled !== "object" || !compiled.reask) return [];
    return [compiled.reask.event, ...(compiled.rounds ? [compiled.rounds.onExhausted] : [])];
  }

  /**
   * The re-ask a trigger form leaf opts into (event-tables.ts `triggerReaskOf`): a leaf with
   * `asks`, a trigger in triggers/ and no table, whose parent routes `reask` back to it.
   */
  private triggerReask(visit: Visit): TriggerReask | undefined {
    if (!visit.info.isLeaf || !this.options.process.module.triggers[visit.info.key]) return;
    const config = visit.chain[visit.chain.length - 1];
    const parent = visit.chain[visit.chain.length - 2];
    return triggerReaskOf(
      config,
      parent?.transitions,
      isAgentState(this.options.process, visit.info.key),
    );
  }

  /** One evaluation's input for the visit's trigger. */
  private inputOf(visit: Visit, trigger: LoadedTrigger, init: boolean) {
    visit.snapshot ??= new TriggerSnapshot();
    return triggerInput(
      trigger.watch,
      this.triggerData(visit),
      {
        now: this.options.now(),
        state: this.triggerState(visit),
        ...(init ? { init: true } : { seen: visit.record.seen }),
      },
      visit.snapshot,
    );
  }

  /**
   * Evaluates the visit's trigger (one at a time); its proposal goes to the gate. An evaluation
   * of changed data (`changed`) starts on the next turn of the event loop and reads every change
   * made until then: one evaluation for a burst of changes, not one each (statewalker-fsm#272).
   * A join over thousands of children reads them all on each evaluation; it is not evaluated on
   * each child's change.
   */
  private evaluate(visit: Visit, changed = false): Promise<void> {
    if (changed && visit.queued) return visit.queued;
    this.pendingEvaluations++;
    const next = this.evaluating.then(async () => {
      if (changed) {
        await nextTurn();
        visit.queued = undefined;
      }
      const trigger = visit.trigger;
      if (!trigger || !visit.ready || this.ended || !visit.active || visit.committed) return;
      let result: Awaited<ReturnType<LoadedTrigger["evaluate"]>>;
      try {
        if (trigger.problem) throw new Error(trigger.problem);
        if (trigger.kind === "subscribe" && visit.record.seen === undefined) {
          // A record without its cursor (an older snapshot): it starts from the data now.
          const armed = await trigger.evaluate(await this.inputOf(visit, trigger, true));
          visit.record.seen = structuredClone(armed.seen);
        }
        visit.record.armed = true;
        result = await trigger.evaluate(await this.inputOf(visit, trigger, false));
      } catch (error) {
        if (!visit.active) return;
        if (isStepBudgetError(error)) this.failBudget(visit, "trigger", error);
        else this.fail(visit, "error", `the trigger failed: ${(error as Error)?.message ?? error}`);
        return;
      }
      if (!visit.active || visit.committed) return;
      visit.wakes = result.wakes;
      this.options.onTimers?.();
      const proposal = result.proposal;
      if (!proposal) return;
      const json = JSON.stringify(proposal);
      if (visit.proposed === json) return;
      visit.proposed = json;
      this.propose(visit, proposal, "trigger", result.seen);
    });
    const done = next.finally(() => {
      this.pendingEvaluations--;
      if (visit.ready) {
        this.options.onEvaluated?.({ state: visit.info.key, visit: visit.number });
      }
    });
    this.evaluating = done.catch(() => {});
    if (changed) visit.queued = done;
    return done;
  }

  /**
   * Resolves once the form changes published so far are recorded and the trigger evaluations
   * they queued are done (their proposals are then at the gate).
   */
  async settled(): Promise<void> {
    await this.data.idle();
    await this.evaluating;
  }

  /**
   * Whether nothing of the instance is at work: the handlers of every active leaf visit finished,
   * no evaluation is queued and no job is being started. Only such an instance may leave the hot
   * set (a handler still running would act on a dropped instance).
   */
  handlersDone(): boolean {
    if (this.ended || this.pendingEvaluations > 0 || this.jobTable?.starting) return false;
    for (const visit of this.visits.values()) {
      if (visit.active && visit.info.isLeaf && !visit.ready) return false;
    }
    return true;
  }

  /**
   * Whether the instance waits for its data or the clock: its leaf's trigger is armed, was
   * evaluated after the visit's handlers finished, proposed nothing still pending, and no
   * evaluation is queued. A leaf whose handlers still work is not waiting (unless it waits for
   * a request, a person's action or a child, which the run's records show).
   */
  /**
   * Handlers or trigger evaluations of its visits still running: the instance is at work, whatever its data says (a
   * visit already waiting for a person runs its handlers again after a reload, statewalker-fsm
   * #115). Code in another isolate takes long enough for a host to see it.
   */
  get busy(): boolean {
    return this.runningHandlers - this.restingSteps > 0 || this.pendingEvaluations > 0;
  }

  waitsForData(): boolean {
    if (this.ended || this.pendingEvaluations > 0) return false;
    // Every running handler only waits in the step API: for the clock or an event.
    if (this.runningHandlers > 0 && this.runningHandlers === this.restingSteps) {
      return !this.jobTable?.starting;
    }
    // A job being started (a child being created) is work under way, not a wait.
    if (this.jobTable?.starting) return false;
    for (const visit of this.visits.values()) {
      if (visit.active && visit.info.isLeaf && visit.trigger && visit.ready && !visit.committed) {
        return true;
      }
    }
    return false;
  }

  /** Where the visit's trigger reads: the instance's data, as of now. */
  private triggerData(visit: Visit): TriggerData {
    const folder = dataFolder(this.options.run, this.id);
    const files = this.options.files;
    const listFiles = async (path: string): Promise<ListEntry[]> => {
      const relative = path.replace(/^\/+|\/+$/g, "");
      // The same check as every other access to the instance's files: inside its data folder.
      const full = relative ? `${folder}/${dataPath(relative)}` : folder;
      if (!(await files.exists(full))) return [];
      const out: ListEntry[] = [];
      for await (const e of files.list(full)) out.push({ name: e.name });
      return out.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
    };
    // Synchronous where the data is in memory: a join over thousands of children awaits nothing
    // per child (statewalker-fsm#217).
    const readFile = async (path: string) => {
      try {
        return await this.files.read(path.replace(/^\/+/, ""));
      } catch {
        return undefined;
      }
    };
    const readShared = async (path: string) => {
      try {
        return (await this.options.shared.read(path.replace(/^\/+/, "")))?.content;
      } catch {
        return undefined;
      }
    };
    return {
      read: (key) => {
        const { kind, path } = parseKey(key);
        switch (kind) {
          case "var": {
            let value: unknown = this.options.variables;
            for (const part of path.split(".")) {
              if (typeof value !== "object" || value === null) return undefined;
              value = (value as Record<string, unknown>)[part];
            }
            return structuredClone(value);
          }
          case "file":
            return readFile(path);
          case "shared":
            return readShared(path);
          case "form": {
            const record = this.data.get(visit.info.key, path);
            if (!record) return undefined;
            return structuredClone(
              record.type === "request" ? record.request : { actions: record.actions ?? {} },
            );
          }
          case "child":
            return this.options.child?.(path);
          case "children":
            // The instance's latest visit of the state: a loop back into it starts afresh.
            return this.options.childrenOf?.(path, this.counts.get(path) ?? 0);
          case "job":
            return structuredClone(this.jobTable?.get(path));
          default:
            return undefined;
        }
      },
      list: async (key) => {
        switch (kindOf(key)) {
          case "var":
            return Object.keys(this.options.variables).map((name) => ({ name }));
          case "form":
            return this.data
              .list()
              .filter((r) => r.state === visit.info.key)
              .map((r) => ({ name: r.key }));
          case "child":
            return (this.options.children?.() ?? []).map((name) => ({ name }));
          case "job":
            return (this.jobTable?.keys() ?? []).map((name) => ({ name }));
          case "file":
            return listFiles(parseKey(key).path);
          case "shared":
            return (await this.options.listShared?.(parseKey(key).path)) ?? [];
          default:
            return [];
        }
      },
      // Children are never removed: the engine keeps them in spawn order.
      appendOnly: (kind) => (kind === "child" ? (this.options.children?.() ?? []) : undefined),
    };
  }

  private fail(visit: Visit, check: StepCheck, message: string) {
    if (visit.active) this.propose(visit, { event: FAILED, facts: { check, message } }, "check");
  }

  /** A call of the visit's code exceeded its step budget (statewalker-fsm#115). */
  private failBudget(visit: Visit, call: BudgetCall, error: StepBudgetError) {
    if (!visit.active) return;
    this.propose(
      visit,
      { event: FAILED, facts: budgetFacts(call, visit.info.key, error) },
      "check",
    );
  }

  private async runVisit(visit: Visit) {
    const ctx = this.context(visit);
    if (visit.timerProblems) return this.fail(visit, "timer", visit.timerProblems.join("; "));
    if (visit.armBudget) return this.failBudget(visit, "trigger", visit.armBudget);
    if (visit.armProblem) return this.fail(visit, "error", visit.armProblem);
    const agentState = isAgentState(this.options.process, visit.info.key);
    if (agentState && !this.options.agents) {
      const message = `${visit.info.key} is an agent state, and the engine has no agent adapter`;
      return this.fail(visit, "agent", message);
    }
    if (visit.info.isLeaf) {
      const missing = await this.missingInputs(visit.info.inputs);
      if (missing.length) {
        return this.fail(visit, "inputs", `missing required inputs: ${missing.join(", ")}`);
      }
      // A resumed visit keeps the baseline of its first start; a new one reads it and has it
      // recorded before its handlers run.
      const key = callKey(visit.info.key, visit.number);
      const restored = this.baselines.get(key);
      if (restored) {
        visit.outputsOnEntry = restored;
        this.baselines.delete(key);
      } else {
        visit.outputsOnEntry = await this.readOutputs(visit.info.outputs);
        const baseline = outputsBaseline(visit.info.key, visit.number, visit.outputsOnEntry);
        if (baseline) await this.options.onOutputs?.(baseline);
      }
    }
    const { handlers } = this.options.process.module;
    const layers = this.options.layers ?? Object.keys(handlers);
    this.runningHandlers++;
    try {
      let handled = false;
      for (const layer of layers) {
        if (!visit.active) return;
        const handler = handlers[layer]?.[visit.info.key];
        if (!handler) continue;
        handled = true;
        const result: unknown = await handler(ctx);
        this.variablesChanged();
        if (typeof result === "function") {
          throw new Error(
            "it returned a function: a handler returns nothing, and records what its state's exit undoes with ctx.onExit",
          );
        }
      }
      // A leaf without a handler does its entry declaratively: opens the forms it declares (their
      // texts from the run's data), writes its files, spawns its children; its table or trigger
      // reads them as `forms.<id>`, `files`, `children` (event-tables.ts). A table leaf always; a
      // trigger leaf (not an agent state, whose agent asks) when it declares forms, writes or a
      // spawn.
      const config = visit.chain[visit.chain.length - 1];
      if (
        !handled &&
        visit.info.isLeaf &&
        (config.table || (hasEntry(config) && !agentState)) &&
        visit.active
      ) {
        await this.tableEntry(visit, ctx, config);
      }
    } catch (error) {
      if (isStepBudgetError(error)) return this.failBudget(visit, "handler", error);
      return this.fail(visit, "error", `a handler failed: ${(error as Error)?.message ?? error}`);
    } finally {
      this.runningHandlers--;
    }
    if (agentState && visit.active) {
      const { failure, replayed } = await this.runAgent(visit);
      if (failure) return this.fail(visit, "agent", failure);
      if (replayed) visit.outputsOnEntry = undefined;
    }
    this.variablesChanged();
    if (!visit.info.isLeaf || !visit.active) return;
    // Its handlers finished: its trigger is evaluated now, then on every change it watches.
    visit.trigger ??= this.triggerOf(visit);
    visit.ready = true;
    await this.evaluate(visit);
  }

  /**
   * Does an agent state's work as its visit's agent job (agent-jobs.ts): started once, awaited,
   * then its outcome applied (files and variables made so, the call recorded once). Returns why
   * the visit fails, if it does; `replayed` when the call ended before this run of the visit.
   */
  private async runAgent(visit: Visit): Promise<{ failure?: string; replayed?: boolean }> {
    const jobs = this.jobTable as Jobs;
    const by = { state: visit.info.key, visit: visit.number };
    // The call's turns, one job each (agent-jobs.ts). A turn an ask ended is done with its slice of
    // the transcript; the visit waits for the ask's form to close (forms are restored: a reload
    // waits again, nothing runs again), then the next turn is a fresh call given the transcript.
    let key: string;
    let before: JobView | undefined;
    let view: JobView | undefined;
    for (let turn = 1; ; turn++) {
      key = agentTurnKey(visit.info.key, visit.number, turn);
      before = jobs.get(key);
      if (!before || before.status === "cancelled") {
        jobs.job(key, { kind: AGENT_JOB, input: { ...by, turn } }, by);
      }
      view = await jobs.whenEnded(key);
      if (!visit.active || !view || view.status === "cancelled") return {};
      if (view.status !== "done") break;
      const pending = pendingOf((view.outcome as AgentOutcome).transcript);
      if (!pending) break;
      // Its next turn is there already (the form closed before; or an alternative copied the
      // call's turns, without its forms): it goes on with it.
      const next = jobs.get(agentTurnKey(visit.info.key, visit.number, turn + 1));
      if (next && next.status !== "cancelled") continue;
      const closed = await this.data.whenClosed(visit.info.key, pending.id);
      if (!visit.active) return {};
      if (!closed) return { failure: `the agent call's ask ${pending.id} is gone` };
    }
    if (view.status !== "done") {
      return { failure: `the agent state failed: ${view.error ?? view.status}` };
    }
    const outcome = view.outcome as AgentOutcome;
    // Made so on every run of the visit: its variables, then the files that differ.
    if (outcome.call?.outputs && !outcome.failure) {
      Object.assign(this.options.variables, structuredClone(outcome.call.outputs));
    }
    for (const { path, content } of outcome.files) {
      const now = await this.files.read(path);
      if (content === null ? now === undefined : now === content) continue;
      if (content === null) await this.files.remove(path);
      else await this.files.write(path, content);
    }
    this.variablesChanged();
    if (outcome.call && !jobs.record(key)?.applied && visit.active) {
      await this.options.onAgentCall?.(visit.info.key, visit.number, structuredClone(outcome.call));
      await jobs.markApplied(key);
    }
    return {
      ...(outcome.failure ? { failure: outcome.failure } : {}),
      ...(before?.status === "done" ? { replayed: true } : {}),
    };
  }

  /** The agent executor of this instance: the live visit's call, its writes staged. */
  private agentExecutor(): JobExecutor {
    const base = dataFolder(this.options.run, this.id);
    return agentExecutor({
      hook: this.options.agents as AgentStates,
      files: this.options.files,
      base,
      staging: (key) => jobStagingFolder(this.options.run, this.id, key),
      outcomeOf: (key) => (this.jobTable as Jobs).record(key)?.outcome as AgentOutcome | undefined,
      closed: (by, ask) => {
        const record = this.data.get(by.state, ask.id);
        if (record?.type !== "request" || record.request.status === "open") return;
        try {
          return { answer: answerOf(record) };
        } catch (error) {
          return { error: (error as Error).message };
        }
      },
      visitFor: (by, store, signal, report) => {
        const visit = [...this.visits.values()].find(
          (v) => v.active && v.info.key === by.state && v.number === by.visit,
        );
        if (!visit) return undefined;
        const live = this.context(visit);
        // A staged write reports nothing: it is done once stored.
        const files = instanceFiles(store, base, async () => {});
        const ctx: StateContext = {
          ...live,
          files,
          variables: structuredClone(this.options.variables),
        };
        return {
          signal: AbortSignal.any([visit.controller.signal, signal]),
          run: this.options.run,
          instance: this.id,
          process: this.options.process,
          ctx,
          ...(this.options.binding ? { binding: this.options.binding } : {}),
          ...spawnedByOf(this.options.spawnedBy?.()),
          store,
          folder: base,
          ...report,
          ask: async (request) => {
            if (!visit.active) throw new Error(`${visit.info.key} exited`);
            return this.data.ask(visit.info.key, visit.number, structuredClone(request));
          },
          request: async (request) => {
            if (!visit.active) throw new Error(`${visit.info.key} exited`);
            return this.data.request(visit.info.key, visit.number, structuredClone(request));
          },
        };
      },
    });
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
  private readOutputs(outputs: DataSpecs | undefined, assign?: Record<string, unknown>) {
    const variables = assign ? { ...this.options.variables, ...assign } : this.options.variables;
    const folder = dataFolder(this.options.run, this.options.id);
    return readOutputDigests(
      outputs,
      (path) => this.files.read(path),
      variables,
      (pattern) => listMatching(this.options.files, folder, pattern),
    );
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

  /**
   * A failed check on the outputs of the composite states `event` leaves (state hierarchies,
   * authoring.md): a composite's declared outputs are the contract of what its substates produce
   * together, so each required one must be present when a leaf's proposal leaves it (the root
   * too, when the instance ends). Only presence is checked: a composite's outputs were often
   * written by an earlier visit of one of its leaves. Like a leaf's own outputs, a variable the
   * proposal assigns counts.
   */
  private async checkCompositeOutputs(
    visit: Visit,
    event: string,
    assign?: Record<string, unknown>,
  ) {
    const declaring = visit.chain
      .slice(0, -1)
      .filter(
        (c) =>
          c.outputs?.files?.some((f) => f.required !== false) ||
          c.outputs?.variables?.some((v) => v.required !== false),
      );
    if (!declaring.length) return undefined;
    const chart = this.options.process.bundle.chart;
    const plan = await planTransition(chart, this.activePath(), this.fsm.event, event);
    const exited = new Set(plan.ops.filter((o) => o.op === "exit").map((o) => o.state));
    const problems: string[] = [];
    for (const c of declaring) {
      if (!exited.has(c.key)) continue;
      const absent = absentOutputs(await this.readOutputs(c.outputs, assign));
      if (absent.length) problems.push(`${c.key} (${absent.join(", ")})`);
    }
    if (!problems.length) return undefined;
    return {
      check: "outputs" as StepCheck,
      message: `"${event}" leaves composite states without their declared outputs: ${problems.join("; ")}`,
    };
  }

  /**
   * A failed check on the declared outputs when the visit ends (statewalker-fsm#304). A state's
   * first visit in the instance must change each one; a later visit (a loop repeating, maybe on
   * unchanged data) must only leave each one present. A variable the proposal assigns counts as
   * produced by it, equal to the old value or not.
   */
  private async checkOutputs(visit: Visit, assign?: Record<string, unknown>) {
    if (!visit.outputsOnEntry) return undefined;
    const after = await this.readOutputs(visit.info.outputs, assign);
    // An assigned variable is produced: its key leaves the baseline.
    const entry = { ...visit.outputsOnEntry };
    for (const [name, value] of Object.entries(assign ?? {})) {
      if (value !== undefined) delete entry[`variable:${name}`];
    }
    if (visit.number === 1) {
      const unchanged = unchangedOutputs(entry, after);
      if (!unchanged.length) return undefined;
      return {
        check: "outputs" as StepCheck,
        message: `declared outputs did not change: ${unchanged.join(", ")}`,
      };
    }
    const absent = absentOutputs(after);
    if (!absent.length) return undefined;
    return {
      check: "outputs" as StepCheck,
      message: `declared outputs are absent: ${absent.join(", ")}`,
    };
  }
}
