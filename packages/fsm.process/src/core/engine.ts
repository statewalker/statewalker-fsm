// The engine: runs processes through the gate on the four required ports. A run is a root
// instance and the child instances spawned from it, all committing through the run's one gate.
import {
  continuationId,
  continuesOn,
  type DataKey,
  ParametersError,
  type ProcessState,
  type RequestAddressee,
  startParameters,
} from "../definitions/index.ts";
import {
  type AgentBinding,
  type AgentStates,
  SPAWN_INPUT_MAX_CHARS,
  type SpawnInputs,
  type SpawnOrigin,
} from "./agent-states.ts";
import { EventBus } from "./bus.ts";
import { ChildrenSummaries, type ChildStatus } from "./children-summary.ts";
import type { AnswerWrite, ChildEnd, SharedData, StateDataRecord } from "./context.ts";
import { Earliest } from "./earliest.ts";
import type { EngineEvents } from "./events.ts";
import { utf8Extents, utf8Text } from "./extents.ts";
import type { DataAddress, DataOutcome, FormDraft, StateDataItem } from "./forms.ts";
import { Gate, type GateInterceptor, type HeldProposal } from "./gate.ts";
import {
  hasStarted,
  Instance,
  type InstanceEnd,
  type InstanceState,
  RunChangeError,
  SpawnError,
  type VisitRef,
} from "./instance.ts";
import type { JobExecutor, Jobs } from "./jobs.ts";
import {
  childInstancePath,
  compareInstances,
  dataFolder,
  dataPath,
  instanceDepth,
  isRunId,
  isWithinInstance,
  ROOT_INSTANCE,
  runFilePath,
  runFolder,
  runIndexPath,
  sharedPath as sharedFilePath,
  sharedFolder,
} from "./layout.ts";
import type { Pacer } from "./pacer.ts";
import {
  type AccessPolicy,
  type AccessTarget,
  type Act,
  type Actor,
  type AuditPort,
  type LoadedProcess,
  missingPorts,
  type Ports,
} from "./ports.ts";
import { SPAWN_JOB, type SpawnInput, spawnExecutor } from "./spawn-jobs.ts";
import { stateChainOf, statePathOf } from "./state-chain.ts";
import type { Timer } from "./timers.ts";
import { TouchedCount } from "./touched-count.ts";
import { childKey, childrenKey, sharedKey } from "./triggers.ts";
import {
  type FileCeilings,
  FileTransferError,
  type StagedUpload,
  type UploadCheck,
  type UploadOptions,
  Uploads,
} from "./uploads.ts";

/** Plugs into the engine through its bus and ports (the history writer is one). */
export type Extension = (engine: Engine) => void;

/**
 * The spawn limits: children per spawning visit, instances per run (the root counts), and children
 * of one spawning visit running at once (the others wait their turn, in spawn order). A host sets
 * them; a process's manifest may only lower them.
 */
export type EngineLimits = {
  spawnsPerState?: number;
  instancesPerRun?: number;
  concurrency?: number;
  /**
   * Milliseconds each exit handler and each cleanup attempt has (statewalker-fsm#150): one that
   * misses it is a failed attempt, and goes on in the background, ignored. A process's manifest
   * may lower it (`limits.exitTimeout`).
   */
  exitTimeout?: number;
};

/** An exit handler's or a cleanup attempt's deadline, by default (statewalker-fsm#150). */
export const DEFAULT_EXIT_TIMEOUT = 60_000;

export const DEFAULT_LIMITS: Required<EngineLimits> = {
  spawnsPerState: 1_000,
  instancesPerRun: 10_000,
  concurrency: 16,
  exitTimeout: DEFAULT_EXIT_TIMEOUT,
};

/** The host's grace period of a cancel, by default: past it, the cancel becomes a terminate. */
export const DEFAULT_CANCEL_GRACE = 60_000;

export type EngineOptions = Ports & {
  extensions?: Extension[];
  limits?: EngineLimits;
  /** Milliseconds a cancelled run has to end before it is terminated ({@link DEFAULT_CANCEL_GRACE}). */
  cancelGrace?: number;
  /** The agent-states hook (the agents module gives one); without it, agent states fail. */
  agents?: AgentStates;
  /** The host's job executors, by job kind (statewalker-root#696); `spawn` is the engine's own. */
  jobs?: Record<string, JobExecutor>;
  /** The optional upload check port: it may refuse an upload before it is staged. */
  uploadCheck?: UploadCheck;
  /** The host's ceilings on uploads (100 MiB per file, 1 GiB per request by default). */
  fileCeilings?: FileCeilings;
  /** The host's audit log: refused acts go there (accepted ones too, if it listens). */
  audit?: AuditPort;
  /**
   * The id of a run's continuation (a root ending with an event its chart lists in `continue`):
   * `<run>.2`, then `.3`, … when absent.
   */
  continuationId?: (run: string) => string;
  /**
   * Holds only the hot set of a run in memory (default true): a child resting on its data or a
   * person leaves it, and loads again when something reaches it (statewalker-root#664).
   */
  hotSet?: boolean;
  /**
   * Runs the commits of every run in slices (statewalker-fsm#226): once the pacer's slice is
   * spent, commits wait until the host begins the next one (a Durable Object, at its next event).
   */
  pacer?: Pacer;
};

/** A write to the run's shared data refused: the file is no longer at the version written on. */
export class SharedWriteError extends Error {
  readonly code = "stale";
  readonly path: string;
  constructor(path: string) {
    super(`shared file "${path}" changed since the version written on`);
    this.name = "SharedWriteError";
    this.path = path;
  }
}

export class EngineConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "EngineConfigError";
  }
}

/** A run id a start cannot use: not a valid id, or the id of a run that exists. */
export class RunIdError extends Error {
  readonly run: string;
  constructor(run: string, why: string) {
    super(`run id ${JSON.stringify(run)} ${why}`);
    this.name = "RunIdError";
    this.run = run;
  }
}

/**
 * Whether `actor` may answer a request with this addressee: `run.answer`, one of its named
 * `actors` when it names any (by kind and id), one of its `kinds`, and one of its `roles`.
 */
async function admits(
  policy: AccessPolicy,
  target: AccessTarget,
  addressee: RequestAddressee | undefined,
  actor: Actor,
): Promise<boolean> {
  if (!(await policy.can(actor, "run.answer", target))) return false;
  if (
    addressee?.actors &&
    !addressee.actors.some((a) => a.kind === actor.kind && a.id === actor.id)
  ) {
    return false;
  }
  if (addressee?.kinds && !addressee.kinds.includes(actor.kind as never)) return false;
  if (addressee?.roles?.length) {
    for (const role of addressee.roles) {
      if (await policy.hasRole(actor, role, target.run as string)) return true;
    }
    return false;
  }
  return true;
}

/** An act the access policy refused. */
export class AccessDeniedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AccessDeniedError";
  }
}

export type StartOptions = {
  /** The definition hash of the process to run. */
  process: string;
  /** Who starts it: the run's owner. */
  actor: Actor;
  /** The root instance's initial variables. */
  parameters?: Record<string, unknown>;
  /** The run's id; a random UUID when absent. */
  runId?: string;
  /** The handler layers that run, in order; all of the bundle's when absent. */
  layers?: string[];
  /** Which agent adapters run the run's agent states. */
  agents?: AgentBinding;
  /** Starts with the gate held: the first proposals wait (a debugger starting a run paused). */
  paused?: boolean;
  /**
   * The run this one continues (statewalker-root#664): its root data and shared data are carried
   * into the new run before its start commit. `process` is that run's root hash.
   */
  continuedFrom?: string;
};

/** The gate controls of a run, for debugging: hold, release, step and force. */
export type RunControl = {
  readonly isHeld: boolean;
  readonly held: HeldProposal[];
  hold(): void;
  release(): void;
  /** Commits the oldest held proposal (that `which` accepts); false when there was none. */
  step(which?: (held: HeldProposal) => boolean): Promise<boolean>;
  /** Sets the one interceptor deciding which proposals wait (a debugger's Run control). */
  intercept(interceptor: GateInterceptor | undefined): void;
  /** Called when a proposal starts or stops waiting; returns an unsubscribe. */
  onHeld(listener: () => void): () => void;
  /** Commits `event` in an instance (the root by default) without a trigger proposing it. */
  force(
    event: string,
    options: { actor: Actor; facts?: Record<string, unknown>; instance?: string },
  ): Promise<boolean>;
  /** Fires a pending timer of an instance now: a forced event by `actor`, held or not. */
  fire(instance: string, timer: string, options: { actor: Actor }): Promise<boolean>;
  /**
   * Moves the token of a running instance to `path` (between commits): the states of the common
   * prefix keep their visits, the others exit and enter. Recorded as a step `moved` by `actor`.
   */
  move(instance: string, path: string[], options: { actor: Actor }): Promise<void>;
  /** Edits a running instance's variables and files (between commits), recorded with `actor`. */
  edit(instance: string, changes: DataEdit, options: { actor: Actor }): Promise<void>;
};

/** A debugger's edit of an instance's data. */
export type DataEdit = {
  variables?: { set?: Record<string, unknown>; unset?: string[] };
  /** Files of the instance's data: their new text, or `null` to remove one. */
  files?: Record<string, string | null>;
};

/** One instance of a run, as a snapshot holds it. */
export type InstanceSnapshot = InstanceState & {
  /** The instance path: `root` for the root instance. */
  instance: string;
  /** The process it runs: its name and definition hash. */
  process: string;
  hash: string;
  /** The run's step counter: the number of the last committed step. */
  step: number;
  /** A child instance's parent: the instance and the visit of the state that spawned it. */
  parent?: { instance: string; state: string; visit: number };
  /** A child instance's item. */
  item?: unknown;
  /** A child's snapshot of its spawning state's declared inputs (its agents' context). */
  spawnInputs?: SpawnInputs;
};

export type ResumeOptions = {
  run: string;
  /** The run's owner, who started it. */
  owner: Actor;
  /** The run's instances, as `snapshot()` gave them. */
  snapshot: InstanceSnapshot[];
  /** The version of each file of the run's shared data. */
  shared?: Record<string, string>;
  /**
   * Failed children whose failure their parent had not received (no `childFailed` committed for
   * them): it is proposed again. The others are not: their parent already handled them.
   */
  undelivered?: string[];
  layers?: string[];
  /** The run's binding of agent adapters, as it started with it. */
  agents?: AgentBinding;
  /** Resumes with the gate held: its proposals wait for a debugger. */
  paused?: boolean;
  /** The run this one continues, when it is a continuation (its next one is numbered after it). */
  continuedFrom?: string;
};

/** A started run, as its host sees it. */
export type RunHandle = {
  readonly id: string;
  readonly owner: Actor;
  readonly control: RunControl;
  /** The root instance's active path; empty once it ended. */
  activePath(): string[];
  /** The run's instances as they are now, between commits: the root first, then its children in spawn order. */
  snapshot(): InstanceSnapshot[];
  /** Resolves when the root instance ends. */
  readonly finished: Promise<InstanceEnd>;
  /**
   * Cancels the run (`run.cancel`), gracefully: every instance, the deepest first, gets `cancel`;
   * a chart may handle it (a compensation state), else the instance's children are cancelled
   * first, then its active states exit innermost first. Open requests are withdrawn, timers
   * dropped; the run ends `cancelled`. Not ended within `grace` (the host's grace period by
   * default), it is terminated. Resolves when the run ends.
   */
  cancel(options: { actor: Actor; grace?: number }): Promise<InstanceEnd>;
  /** Terminates the run (`run.terminate`): every instance unwinds (its exits run, leaf first) and ends `terminated`. */
  terminate(options: { actor: Actor }): Promise<InstanceEnd>;
  /**
   * Tells an instance (the root by default) of writes made outside the engine, as data keys
   * (`file:/inbox/a.txt`, `shared:/votes.json`): the triggers watching them are evaluated.
   */
  notify(keys: DataKey[], options?: { instance?: string }): Promise<void>;
  /**
   * Sends an event to the step API of an instance's handlers (the root by default): a
   * `step.waitForEvent` of its `type` takes it, oldest first (statewalker/statewalker-root#884).
   * Checked as an answer: `actor` needs `run.answer`.
   */
  sendEvent(
    event: { type: string; payload: unknown },
    options: { actor: Actor; instance?: string },
  ): Promise<void>;
};

/**
 * The state data of a live run: what its active states show, ask and offer, and the acts on it.
 * Every act is checked with the access policy: `run.answer`, and for an answer the addressee.
 */
export type RunData = {
  /** Every record of the run's active visits: the root's first, then its children's. */
  list(): StateDataItem[];
  /**
   * Whether any record of `list()` is an open request: the run waits for an answer. Kept as the
   * run's data changes, so it reads in constant time and copies nothing (statewalker-fsm#271).
   */
  hasOpenRequest(): boolean;
  /**
   * Answers an open request: a data write, recorded, after which the triggers it woke run and
   * their proposals commit (unless the gate holds them) before it resolves. Refused
   * `not-writable` (the actor may not answer it), `gone` (no such request, or its state exited),
   * `stale` (already answered), `invalid` (does not fit).
   */
  answer(
    address: DataAddress,
    write: AnswerWrite,
    actor: Actor,
    options?: {
      /**
       * Who answers *as* `actor` (answering as someone else): needs `run.change`, skips the
       * addressee check, and is recorded beside the answerer.
       */
      by?: Actor;
    },
  ): Promise<DataOutcome>;
  /**
   * Keeps the draft of an open request in its record (what a person filled in so far), so it
   * survives an unload until the request is answered. Checked like an answer: `run.answer` and
   * the addressee. Refused `gone`, `stale` (no longer open) or `invalid` (not its properties).
   */
  draft(address: DataAddress, draft: FormDraft, actor: Actor): Promise<DataOutcome>;
  /** Runs an action offered on a view: `run.answer` needed; refused `disabled` once it ran. */
  run(
    address: DataAddress,
    action: string,
    input: Record<string, unknown>,
    actor: Actor,
  ): Promise<DataOutcome>;
  /** Whether the actor may answer the request at `address`: `run.answer` and the addressee. */
  mayAnswer(address: DataAddress, actor: Actor): Promise<boolean>;
  /**
   * Why an answer would be refused now, access aside: `gone`, `stale` (no longer open) or
   * `invalid`. The first answer written wins: one checked here may still be refused `stale`.
   */
  check(address: DataAddress, write: AnswerWrite): DataOutcome | undefined;
};

export type Engine = {
  readonly ports: Ports;
  readonly bus: EventBus<EngineEvents>;
  start(options: StartOptions): Promise<RunHandle>;
  /** The snapshot of a run this engine advances; undefined once it ended, or for another run. */
  snapshot(run: string): InstanceSnapshot[] | undefined;
  /**
   * One instance of a run this engine advances, as `snapshot` gives it; undefined for another run
   * or instance. Costs that instance only.
   */
  instance(run: string, instance: string): InstanceSnapshot | undefined;
  /**
   * Whether every instance of a run this engine advances rests: it ended, or waits (for its turn,
   * an answer to an open request or an offered action, a timer or its data, a running child).
   * True for another run. Reads the members in place, without snapshots.
   */
  rests(run: string): boolean;
  /**
   * The instances of a run this engine holds in memory (its hot set): those with work in flight
   * and their ancestors. Empty for another run. The others are in the run store only, and load
   * when something reaches them.
   */
  held(run: string): string[];
  /**
   * The instances of a run this engine advances that wait for their data or the clock: their
   * leaf's trigger was evaluated once its handlers finished, and nothing is pending. Empty for
   * another run.
   */
  waitingForData(run: string): string[];
  /**
   * The instances of a run this engine advances that have work in flight and do not wait for a
   * person: a handler or an agent call running, a trigger being evaluated, a job being started, an
   * instance waking (statewalker-fsm#361). An instance whose call waits for one of its forms to
   * close is not at work; one merely having a form open beside its work is. Empty for another run.
   */
  working(run: string): string[];
  /**
   * Whether the engine is at work on a run between its rests: a commit, a cancel, a child being
   * entered, or a job being started (a child being created). False for another run.
   */
  isBusy(run: string): boolean;
  /**
   * Delivers the outcome (or failure) of a job run elsewhere (statewalker-root#696): recorded
   * once, unless the job's generation was superseded or it already ended. True when recorded;
   * false too when this engine does not advance the run or has no such instance.
   */
  deliverJob(
    run: string,
    delivery: { instance: string; key: string; digest: string } & (
      | { outcome: unknown }
      | { error: string }
    ),
  ): Promise<boolean>;
  /** Continues a run from its snapshot (a run another engine advanced, then stopped). */
  resume(options: ResumeOptions): Promise<RunHandle>;
  /** The state data of a run this engine advances; undefined once it ended, or for another run. */
  data(run: string): RunData | undefined;
  /**
   * Stages an upload for an open files request of a live run, checked as answering it
   * (`run.answer` and the addressee), sized and hashed while it streams, against the request's
   * limits under the host's ceilings, then by the upload check. Rejects with a
   * `FileTransferError` naming why. An accepted answer names the upload to commit it.
   */
  uploadFile(
    options: UploadOptions,
    content: AsyncIterable<Uint8Array>,
    actor: Actor,
  ): Promise<StagedUpload>;
  /** Removes uploads no accepted answer named within 24 h. */
  expireUploads(): Promise<void>;
  /** The handle of a run this engine advances; undefined once it ended, or for another run. */
  handle(run: string): RunHandle | undefined;
  /**
   * Drops a run this engine advances from memory, at rest (statewalker-root#663): its last
   * checkpoint holds it, and `history.resume` brings it back. Refused (false) while the engine is
   * at work on it or its gate holds a proposal; false too for a run this engine does not advance.
   * Its handle's `finished` never settles.
   */
  release(run: string): boolean;
  /**
   * Asks the access policy whether `actor` may perform `act` on `target`, and tells the host's
   * audit: a refusal always, an acceptance when it listens.
   */
  allowed(actor: Actor, act: Act, target: AccessTarget, detail?: string): Promise<boolean>;
};

/**
 * A path inside the shared folder, normalized (`./a//b` is `a/b`), so that every alias of a file
 * shares its version. Absolute paths, `..` and backslashes are refused.
 */
function sharedPath(path: string): string {
  const parts = path.split("/").filter((p) => p !== "" && p !== ".");
  if (path.startsWith("/") || path.includes("\\") || parts.includes("..") || !parts.length) {
    throw new Error(`"${path}" is not a path inside the run's shared data`);
  }
  return parts.join("/");
}

type ParentRef = { instance: string; state: string; visit: number };

/** One instance of a run, as the run tracks it. */
type Member = {
  id: string;
  hash: string;
  process: LoadedProcess;
  instance: Instance;
  parent?: ParentRef;
  item?: unknown;
  /** The spawning state's declared inputs at spawn time (the child's agents' context). */
  spawnInputs?: SpawnInputs;
  /** `waiting`: spawned, waiting its turn; `running`: entered its states; `ended`. */
  status: "waiting" | "running" | "ended";
  /** How it ended. */
  end?: InstanceEnd;
  /** An instance that had ended when the run was resumed: its snapshot, frozen. */
  frozen?: InstanceSnapshot;
  /**
   * Out of the hot set (statewalker-root#664): the instance object is dropped, its checkpoint kept
   * as plain data, and the records of its state data (what the run lists and answers) kept small.
   * `instance` throws while parked: `wake` loads it back.
   */
  parked?: Parked;
  /** The wake under way, shared by every caller reaching the member meanwhile. */
  waking?: Promise<void>;
  /** Acts on the member under way (an answer, a notify, a debugger change): it stays hot. */
  pins?: number;
  finished: Promise<ChildEnd>;
  settle(end: ChildEnd): void;
};

/** A member out of the hot set: its snapshot and its state data records. */
type Parked = { snapshot: InstanceSnapshot; records: StateDataRecord[] };

/** A due timer of a run, and what firing it does. */
type DueTimer = {
  instance: string;
  timer: Timer;
  fire(firedAt: number): void;
  /** Marks its instance's timers changed (it is firing). */
  changed(): void;
};

/** What the engine's alarm asks of a live run: its earliest timer and its due ones. */
type RunTimers = {
  next(): number | undefined;
  due(now: number): DueTimer[];
  /** A member's timers may have changed (every member's, without one): recomputed on `next`. */
  changed(member?: Member): void;
};

/** The children of one spawning visit. */
type Group = {
  members: string[];
  running: number;
  waiting: string[];
  /** False once the spawning visit ended: waiting children no longer start. */
  open: boolean;
  concurrency: number;
};

export function createEngine(options: EngineOptions): Engine {
  const missing = missingPorts(options);
  if (missing.length) {
    throw new EngineConfigError(`the engine needs the required ports: ${missing.join(", ")}`);
  }
  const { runStore, clock, loader, policy } = options;
  const ports: Ports = { runStore, clock, loader, policy };
  const limits: Required<EngineLimits> = { ...DEFAULT_LIMITS, ...options.limits };
  const cancelGrace = options.cancelGrace ?? DEFAULT_CANCEL_GRACE;
  const hotSet = options.hotSet ?? true;
  const pacer = options.pacer;
  const continuationIdOf = options.continuationId;
  const hook = options.agents;
  const hostExecutors = options.jobs ?? {};
  const bus = new EventBus<EngineEvents>();
  /** The runs this engine advances, until they end: their snapshots. */
  const live = new Map<string, () => InstanceSnapshot[]>();
  /** The runs this engine advances: the instances each holds in memory. */
  const heldOf = new Map<string, () => string[]>();
  /** The runs this engine advances: one instance's snapshot, and whether the run rests. */
  const oneOf = new Map<string, (instance: string) => InstanceSnapshot | undefined>();
  const restsOf = new Map<string, () => boolean>();
  /** The runs this engine advances: runs an act on an instance, woken and kept hot meanwhile. */
  const wakers = new Map<string, <T>(instance: string, act: () => Promise<T>) => Promise<T>>();
  /** The runs this engine advances: their instances waiting for their data or the clock. */
  const waiting = new Map<string, () => string[]>();
  const workingOf = new Map<string, () => string[]>();
  /** The runs this engine advances: the job table of each of their running instances. */
  const jobTables = new Map<string, (instance: string) => Jobs | undefined>();
  /** The runs this engine advances: whether it is at work on them (see Engine.isBusy). */
  const busyRuns = new Map<string, () => boolean>();
  const runData = new Map<string, RunData>();
  const uploaders = new Map<string, Engine["uploadFile"]>();
  const uploads = new Uploads(runStore.files, {
    now: () => clock.now(),
    check: options.uploadCheck,
    ceilings: options.fileCeilings,
  });
  const handles = new Map<string, RunHandle>();
  /** The runs this engine advances: how each is dropped from memory (Engine.release). */
  const releasers = new Map<string, () => void>();
  const audit = options.audit;

  async function report(
    ok: boolean,
    actor: Actor,
    act: Act,
    target: AccessTarget,
    detail?: string,
  ) {
    const record = { actor, act, target, at: clock.now(), ...(detail ? { detail } : {}) };
    try {
      if (!ok) await audit?.refused(record);
      else await audit?.accepted?.(record);
    } catch {
      // The audit log failing never changes the answer.
    }
  }
  const refuse = (actor: Actor, act: Act, target: AccessTarget, detail?: string) =>
    report(false, actor, act, target, detail);
  async function allowed(actor: Actor, act: Act, target: AccessTarget, detail?: string) {
    const ok = await policy.can(actor, act, target);
    await report(ok, actor, act, target, detail);
    return ok;
  }

  // The one alarm: armed for the earliest timer of every live run, through the clock port. Each
  // run keeps its members' next times, and the engine its runs' (core/earliest.ts): a change
  // recomputes the timers of the instance it is about only (statewalker-fsm#224).
  const timerRuns = new Set<RunTimers>();
  const runAlarms = new Earliest<RunTimers>();
  let armed: number | undefined;
  let firePending = false;
  /** Marks a member's timers (or a run's, without one) changed, without arming the alarm. */
  const timersChanged = (run: RunTimers, member?: Member) => {
    // A run let go of (ended, released) has no timers: a late change of one of its instances (a
    // handler still running) must not bring it back into the alarm.
    if (!timerRuns.has(run)) return;
    run.changed(member);
    runAlarms.changed(run);
  };
  /** Arms the alarm for the earliest timer, after marking what changed (nothing: as it is). */
  const reschedule = (run?: RunTimers, member?: Member) => {
    if (run) timersChanged(run, member);
    const next = runAlarms.at((r) => r.next());
    if (next === armed) return;
    armed = next;
    clock.setAlarm(next);
  };
  /** Fires every due timer, in `fireAt` order across runs; overdue ones too, late but never skipped. */
  const fireDue = () => {
    firePending = false;
    const now = clock.now();
    const due = [...timerRuns].flatMap((run) => run.due(now));
    due.sort(
      (a, b) =>
        a.timer.fireAt - b.timer.fireAt ||
        compareInstances(a.instance, b.instance) ||
        (a.timer.id < b.timer.id ? -1 : a.timer.id > b.timer.id ? 1 : 0),
    );
    for (const d of due) d.fire(now);
    for (const d of due) d.changed();
    reschedule();
  };
  clock.onAlarm(() => {
    armed = undefined;
    if (firePending) return;
    firePending = true;
    queueMicrotask(fireDue);
  });

  /** The pinned closure: the root and every process it can reach, loaded by definition hash. */
  async function loadClosure(root: string): Promise<Map<string, LoadedProcess>> {
    const closure = new Map<string, LoadedProcess>();
    const pending = [root];
    while (pending.length) {
      const hash = pending.shift() as string;
      if (closure.has(hash)) continue;
      const loaded = await loader.load(hash);
      closure.set(hash, loaded);
      pending.push(...Object.values(loaded.bundle.manifest.spawns ?? {}));
    }
    return closure;
  }

  type Launch = {
    run: string;
    owner: Actor;
    hash: string;
    variables: Record<string, unknown>;
    layers?: string[];
    agents?: AgentBinding;
    paused?: boolean;
    continuedFrom?: string;
    /** The run's instances and shared versions to resume from; a new run starts when absent. */
    resume?: {
      snapshot: InstanceSnapshot[];
      shared: Record<string, string>;
      undelivered: string[];
    };
  };

  async function launch(options: Launch): Promise<RunHandle> {
    const { run } = options;
    const launched = options;
    const closure = await loadClosure(options.hash);
    const refused = hook?.check?.([...closure.values()], options.agents);
    if (refused) throw new EngineConfigError(`run ${run} is refused: ${refused}`);
    const rootProcess = closure.get(options.hash) as LoadedProcess;
    /**
     * A form opened to named actors (`ctx.form`'s `to`) none of whom may answer it now (left the
     * role, no `run.answer`): nobody can, so it waits for its deadline or its withdrawal. The
     * handler could not know (`hasRole` is asynchronous); the run's log says so, once, at opening.
     */
    const warnUnanswerable = async (instance: string, record: StateDataRecord) => {
      if (record.type !== "request") return;
      const { addressee, id: form } = record.request;
      const target = { run, process: rootProcess.bundle.manifest.name };
      for (const to of addressee?.actors ?? []) {
        if (await admits(policy, target, addressee, to).catch(() => false)) return;
      }
      const to = addressee?.actors?.length === 1 ? addressee.actors[0] : addressee?.actors;
      const named = (addressee?.actors ?? []).map((a) => `${a.kind}:${a.id}`).join(", ");
      await bus
        .emit("log", {
          run,
          instance,
          state: [record.state],
          message: `the form "${form}" is addressed to ${named}, who may not answer it now: nobody can answer it until its deadline or its withdrawal`,
          data: { form, to },
        })
        .catch(() => {});
    };
    let step = Math.max(0, ...(options.resume?.snapshot ?? []).map((s) => s.step));
    let settle: { resolve(end: InstanceEnd): void; reject(error: unknown): void } | undefined;
    const finished = new Promise<InstanceEnd>((resolve, reject) => {
      settle = { resolve, reject };
    });
    const gate = new Gate({
      onDropped: (instance, proposal) =>
        void bus
          .emit("proposal.dropped", {
            run,
            instance,
            event: proposal.event,
            reason: "its visit or its instance had ended",
          })
          .catch(() => {}),
      onError: (error) => settle?.reject(error),
      ...(pacer ? { pace: () => pacer.admit() } : {}),
    });
    if (options.paused) gate.hold();
    const members = new Map<string, Member>();
    /**
     * The running members with an open request: whether the run waits for an answer, read on
     * every data change and commit without copying the run's records. A member is touched when
     * its records, its status or where its records live (parked or not) change.
     */
    const asking = new TouchedCount<Member>((m) => {
      if (m.status !== "running") return false;
      const records = m.parked?.records ?? m.instance.data.live();
      for (const r of records) if (r.type === "request" && r.request.status === "open") return true;
      return false;
    });
    /** The summaries of each instance's states' children (`children:<state>`). */
    const summaries = new ChildrenSummaries();
    /** A child as its parent's summary counts it: waiting, running, or how it ended. */
    const summaryStatus = (m: Member): ChildStatus => {
      if (m.status !== "ended") return m.status;
      return m.end?.status ?? m.frozen?.status ?? "terminated";
    };
    /** A member's status, records or place changed: what reads it is brought up to date. */
    const touched = (m: Member) => {
      asking.touch(m);
      if (m.parent) summaries.count(m.id, m.parent, summaryStatus(m));
    };
    const groups = new Map<string, Group>();
    const childCounts = new Map<string, number>();
    /** The children of each instance, in spawn order: what `child:*` lists. */
    const childIds = new Map<string, string[]>();
    /** Each child's `child:` value, and what it was built from. */
    const childMemos = new WeakMap<
      Member,
      { status: Member["status"]; end?: InstanceEnd; frozen?: InstanceSnapshot; value: object }
    >();
    const groupKey = (instance: string, ref: VisitRef) => `${instance}|${ref.state}|${ref.visit}`;
    const limit = (name: keyof EngineLimits, process: LoadedProcess) =>
      Math.min(limits[name], process.bundle.manifest.limits?.[name] ?? Number.POSITIVE_INFINITY);

    // The run's shared data: versions are the stamps of the writes that made them. Reads and
    // writes run one at a time, in order, so a read gives a file's content with its own version:
    // a write that ends while a slow store reads must not lend its version to the old content
    // (statewalker/statewalker-fsm#173).
    const versions = new Map(Object.entries(options.resume?.shared ?? {}));
    let sharedQueue: Promise<unknown> = Promise.resolve();
    const inTurn = <T>(fn: () => Promise<T>): Promise<T> => {
      const next = sharedQueue.then(fn);
      sharedQueue = next.catch(() => {});
      return next;
    };
    let localVersion = 0;
    const sharedFor = (instance: string): SharedData => {
      const full = (path: string) => runFilePath(run, sharedFilePath(path));
      return {
        read(given) {
          let path: string;
          try {
            path = sharedPath(given);
          } catch (error) {
            return Promise.reject(error);
          }
          const target = full(path);
          return inTurn(async () => {
            if (!(await runStore.files.exists(target))) return undefined;
            const content = await utf8Text(runStore.files.read(target));
            return { content, version: versions.get(path) ?? "" };
          });
        },
        write(given, content, written = {}) {
          let path: string;
          try {
            path = sharedPath(given);
          } catch (error) {
            return Promise.reject(error);
          }
          const target = full(path);
          return inTurn(async () => {
            const exists = await runStore.files.exists(target);
            const current = exists ? (versions.get(path) ?? "") : undefined;
            if (written.version !== current) throw new SharedWriteError(path);
            // In extents: the text is the one whole copy (statewalker-fsm#227).
            await runStore.files.write(target, utf8Extents(content));
            const event: EngineEvents["data.written"] = {
              run,
              instance,
              path,
              content,
              shared: true,
            };
            await bus.emit("data.written", event);
            const version = event.version ?? `local-${++localVersion}`;
            versions.set(path, version);
            for (const m of members.values()) {
              reach(m, (instance) => instance.changed([sharedKey(path)]));
            }
            return version;
          });
        },
      };
    };

    /** The actor answering as another, per request being answered (`instance/state/key`). */
    const answeringAs = new Map<string, Actor>();
    /** The files requests whose answer is moving its uploads into the inputs now. */
    const committingFiles = new Set<string>();
    const answerKey = (instance: string, record: { state: string; key: string }) =>
      `${instance}/${record.state}/${record.key}`;

    const createMember = (
      id: string,
      hash: string,
      variables: Record<string, unknown>,
      parent?: ParentRef,
      item?: unknown,
      spawnInputs?: SpawnInputs,
    ): Member => {
      const process = closure.get(hash) as LoadedProcess;
      let settleChild: (end: ChildEnd) => void = () => {};
      const member = {
        id,
        hash,
        process,
        ...(parent ? { parent } : {}),
        ...(item !== undefined ? { item } : {}),
        ...(spawnInputs ? { spawnInputs } : {}),
        status: "waiting",
        finished: new Promise<ChildEnd>((resolve) => {
          settleChild = resolve;
        }),
        settle: (end: ChildEnd) => settleChild(end),
      } as Member;
      let live: Instance | undefined;
      Object.defineProperty(member, "instance", {
        get: () => {
          if (!live) throw new Error(`instance ${id} of run ${run} is out of the hot set`);
          return live;
        },
        set: (value: Instance | undefined) => {
          live = value;
        },
      });
      member.instance = newInstance(member, variables, item);
      members.set(id, member);
      touched(member);
      if (parent) {
        const siblings = childIds.get(parent.instance);
        if (siblings) siblings.push(id);
        else childIds.set(parent.instance, [id]);
      }
      return member;
    };

    /**
     * A child's origin, for its agent calls' context: its parent's process and the state that
     * spawned it, from the parent's pinned chart (the same after a resume).
     */
    const spawnOriginOf = (member: Member): SpawnOrigin | undefined => {
      const ref = member.parent;
      const parent = ref ? members.get(ref.instance) : undefined;
      if (!ref || !parent) return undefined;
      const { chart, manifest } = parent.process.bundle;
      const path = statePathOf(chart, ref.state) ?? [chart.key, ref.state];
      const config = stateChainOf(chart, path).at(-1) as ProcessState;
      const processDescription = chart.description ?? manifest.description;
      return {
        process: manifest.name,
        ...(processDescription ? { processDescription } : {}),
        ...(chart.outcome ? { processOutcome: chart.outcome } : {}),
        path,
        ...(config.description ? { description: config.description } : {}),
        ...(config.outcome ? { outcome: config.outcome } : {}),
        ...(member.spawnInputs ? { inputs: structuredClone(member.spawnInputs) } : {}),
      };
    };

    /**
     * The inputs `parent`'s state `state` and its ancestors declare (outermost first, each name or
     * path once), with the variables' values now: what a child spawned there keeps. Names in
     * `skip` (the child's parameters) are left out; undefined when nothing is left.
     */
    const spawnInputsOf = (
      parent: Member,
      state: string,
      skip: Set<string>,
    ): SpawnInputs | undefined => {
      const { chart } = parent.process.bundle;
      const path = statePathOf(chart, state) ?? [chart.key, state];
      const names = new Set<string>();
      const paths = new Set<string>();
      const declared: Array<{ name: string; description?: string }> = [];
      const files: NonNullable<SpawnInputs["files"]> = [];
      for (const level of stateChainOf(chart, path) as ProcessState[]) {
        for (const v of level.inputs?.variables ?? []) {
          if (names.has(v.name) || skip.has(v.name)) continue;
          names.add(v.name);
          declared.push({ name: v.name, ...(v.description ? { description: v.description } : {}) });
        }
        for (const f of level.inputs?.files ?? []) {
          if (paths.has(f.path)) continue;
          paths.add(f.path);
          files.push({ path: f.path, ...(f.description ? { description: f.description } : {}) });
        }
      }
      const values = parent.instance.variableValues(declared.map((v) => v.name));
      const variables = declared.map(({ name, description }) => {
        const full = JSON.stringify(values[name] ?? null) ?? "null";
        const cut = full.length > SPAWN_INPUT_MAX_CHARS;
        return {
          name,
          json: cut ? full.slice(0, SPAWN_INPUT_MAX_CHARS) : full,
          ...(cut ? { cut: full.length } : {}),
          ...(description ? { description } : {}),
        };
      });
      if (!variables.length && !files.length) return undefined;
      return {
        ...(variables.length ? { variables } : {}),
        ...(files.length ? { files } : {}),
      };
    };

    /** A member's instance object, over the run's ports and bus. */
    const newInstance = (
      member: Member,
      variables: Record<string, unknown>,
      item: unknown,
    ): Instance => {
      const { id, process } = member;
      return new Instance({
        run,
        id,
        process,
        spawnedBy: () => spawnOriginOf(member),
        variables,
        ...(item !== undefined ? { item } : {}),
        files: runStore.files,
        shared: sharedFor(id),
        gate,
        layers: options.layers,
        now: () => clock.now(),
        exitTimeout: limit("exitTimeout", process),
        log: (state, message, data) =>
          void bus
            .emit("log", { run, instance: id, state, message, ...(data ? { data } : {}) })
            .catch(() => {}),
        onStep: async (committed) => {
          await bus.emit("step", { run, instance: id, step: ++step, ...committed });
          sweep();
        },
        onEnd: (end) => ended(member, end),
        onWrite: (path, content) => bus.emit("data.written", { run, instance: id, path, content }),
        checkSpawn: (ref, input, key) => checkSpawn(member, ref, input, key),
        onData: (change, record, actor, action) => {
          touched(member);
          if (
            change === "opened" &&
            record.type === "request" &&
            record.request.addressee?.actors
          ) {
            void warnUnanswerable(id, record);
          }
          const by = change === "answered" ? answeringAs.get(answerKey(id, record)) : undefined;
          return bus.emit("state.data", {
            run,
            instance: id,
            change,
            record,
            ...(actor ? { actor } : {}),
            ...(action ? { action } : {}),
            ...(by ? { by } : {}),
          });
        },
        onDataRestored: () => touched(member),
        onDataRemoved: async (record) => {
          touched(member);
          if (record.type === "request" && record.request.kind === "files") {
            await uploads.drop(run, { instance: id, state: record.state, key: record.key });
          }
          await bus.emit("state.data.removed", {
            run,
            instance: id,
            state: record.state,
            visit: record.visit,
            key: record.key,
          });
        },
        onTimers: () => reschedule(timers, member),
        onEvaluated: (ref) => {
          sweep();
          void bus
            .emit("trigger.evaluated", { run, instance: id, state: ref.state, visit: ref.visit })
            .catch(() => {});
        },
        child: (instance) => childData(id, instance),
        children: () => childIds.get(id) ?? [],
        childrenOf: (state, visit) => summaries.of(id, state, visit),
        listShared: async (folder) => {
          // The same check as every shared read and write: inside the run's shared folder.
          const relative = folder.replace(/^\/+|\/+$/g, "");
          const full = relative
            ? runFilePath(run, sharedFilePath(sharedPath(relative)))
            : sharedFolder(run);
          if (!(await runStore.files.exists(full))) return [];
          const entries: { name: string }[] = [];
          for await (const e of runStore.files.list(full)) entries.push({ name: e.name });
          return entries.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
        },
        onCancel: (record) => bus.emit("instance.cancel", { run, instance: id, ...record }),
        onGraceOver: () => void terminateRun(undefined, "grace").catch((e) => settle?.reject(e)),
        ...(options.agents ? { binding: options.agents } : {}),
        ...(hook ? { agents: hook } : {}),
        executors: executorsFor(() => member),
        onJob: (record) => bus.emit("job.recorded", { run, instance: id, record }),
        onAgentCall: (state, visit, record) =>
          bus.emit("agent.call", { run, instance: id, state, visit, record }),
        onOutputs: (baseline) => bus.emit("outputs.read", { run, instance: id, ...baseline }),
        onCleanup: (record) => bus.emit("cleanup", { run, instance: id, record }),
        onTransition: (transition) => bus.emit("transition", { run, instance: id, transition }),
        onVisitEnd: (ref) => {
          const group = groups.get(groupKey(id, ref));
          if (!group) return;
          group.open = false;
          group.waiting.length = 0;
          // Its unfinished children are cancelled (between commits: this exit is in one).
          for (const child of group.members) {
            const m = members.get(child);
            if (m && m.status !== "ended") {
              void cancelTree(m).catch((e) => settle?.reject(e));
            }
          }
        },
      });
    };

    /**
     * A child as `child:<instance>` reads it in its parent: running, or how it ended. Frozen, and
     * built once per change of the child (what it is built from), so a join over `child:*` reads
     * only the children that changed (statewalker-fsm#217).
     */
    const childData = (parent: string, instance: string) => {
      const m = members.get(instance);
      if (!m || m.parent?.instance !== parent) return undefined;
      const memo = childMemos.get(m);
      if (memo && memo.status === m.status && memo.end === m.end && memo.frozen === m.frozen) {
        return memo.value;
      }
      const process = m.process.bundle.manifest.name;
      const end = m.end ?? (m.frozen && { status: m.frozen.status, event: m.frozen.machine.event });
      const value = Object.freeze(
        end && m.status === "ended"
          ? { instance, process, status: end.status, ...(end.event ? { event: end.event } : {}) }
          : { instance, process, status: m.status },
      );
      childMemos.set(m, { status: m.status, end: m.end, frozen: m.frozen, value });
      return value;
    };
    /** A child's data changed: its parent's triggers watching it are evaluated. */
    const childChanged = (m: Member) => {
      const parent = m.parent;
      if (!parent) return;
      summaries.count(m.id, parent, summaryStatus(m));
      reach(members.get(parent.instance), (i) =>
        i.changed([childKey(m.id), childrenKey(parent.state)]),
      );
    };

    const groupOf = (parent: Member, ref: VisitRef): Group => {
      const key = groupKey(parent.id, ref);
      let group = groups.get(key);
      if (!group) {
        const concurrency = limit("concurrency", parent.process);
        group = { members: [], running: 0, waiting: [], open: true, concurrency };
        groups.set(key, group);
      }
      return group;
    };

    /** Children whose first states are being entered: the run is not resting meanwhile. */
    let entering = 0;
    /** Enters a child's first states (step 0), between commits. */
    const enter = async (member: Member) => {
      entering++;
      try {
        await enterNow(member);
      } finally {
        entering--;
      }
    };
    const enterNow = (member: Member) =>
      gate.run(async () => {
        member.status = "running";
        touched(member);
        timersChanged(timers, member);
        childChanged(member);
        await member.instance.start((visits) =>
          bus.emit("step", {
            run,
            instance: member.id,
            step: 0,
            event: "",
            visits,
            source: "start",
            from: [],
            to: member.instance.activePath(),
          }),
        );
      });

    /** Starts waiting children while their spawning visit is open and has room. */
    const startWaiting = (group: Group) => {
      while (group.open && group.waiting.length && group.running < group.concurrency) {
        const member = members.get(group.waiting.shift() as string) as Member;
        // A waiting child that was cancelled (or terminated) has ended: it never starts.
        if (member.status !== "waiting") continue;
        group.running++;
        void enter(member);
      }
    };

    async function ended(member: Member, ended: InstanceEnd) {
      // The run commit the chart asks for goes to the history's event only: the end itself (the
      // run's result, a spawn job's outcome) never carries it (statewalker-fsm#381).
      const { commit, ...end } = ended;
      const wasRunning = member.status === "running";
      member.status = "ended";
      member.end = end;
      touched(member);
      childChanged(member);
      // A root ending with a continuing event names its continuation in its end (the history
      // writes it in the run's last commit), then starts it (statewalker-root#664).
      const continuedAs =
        member.id === ROOT_INSTANCE &&
        end.status === "completed" &&
        continuesOn(member.process.bundle.chart, end.event)
          ? (continuationIdOf?.(run) ?? continuationId(run, !!launched.continuedFrom))
          : undefined;
      const final = continuedAs ? member.instance.state().variables : undefined;
      await bus.emit("instance.ended", {
        run,
        instance: member.id,
        ...end,
        ...(continuedAs ? { continuedAs } : {}),
        ...(commit ? { commit } : {}),
      });
      if (continuedAs) {
        // A refused start (the id taken, the owner no longer allowed, a bundle missing) does not
        // fail the run, which ended: its `continuedAs` stays, and the refusal goes to its log.
        try {
          await start({
            process: launched.hash,
            actor: launched.owner,
            parameters: structuredClone(final),
            runId: continuedAs,
            ...(launched.layers ? { layers: launched.layers } : {}),
            ...(launched.agents ? { agents: launched.agents } : {}),
            continuedFrom: run,
          });
        } catch (error) {
          await bus
            .emit("log", {
              run,
              instance: member.id,
              state: [],
              message: `the continuation ${continuedAs} did not start: ${(error as Error).message}`,
            })
            .catch(() => {});
        }
      }
      const name = member.process.bundle.manifest.name;
      member.settle({ instance: member.id, process: name, ...end });
      await deliverEnd(member, { instance: member.id, process: name, ...end });
      // An ended child keeps only its snapshot, once the run rests (sweep).
      sweep();
      // The run stays live while any instance runs: children may outlive the root.
      if (![...members.values()].some((m) => m.status === "running")) forget();
      if (!member.parent) {
        settle?.resolve(end);
        return;
      }
      const group = groups.get(groupKey(member.parent.instance, member.parent));
      if (group && wasRunning) {
        group.running--;
        startWaiting(group);
      }
      if (end.status === "failed") {
        const ref = member.parent;
        reach(members.get(ref.instance), (i) =>
          i.childFailed(ref, { child: member.id, process: name, event: end.event }),
        );
      }
    }

    /**
     * Spawns checked whose child is not created yet (a limit counts them): the spawning visit's
     * group, by `<parent>|<job key>`. Freed once the job is done with its start, whatever became of it.
     */
    const reserved = new Map<string, string>();
    const reservedIn = (group: string) => [...reserved.values()].filter((g) => g === group).length;
    const release = (parent: Member, key: string) => reserved.delete(`${parent.id}|${key}`);

    /** Checks a new spawn of `parent`'s visit `ref`: throws a SpawnError when a step check fails. */
    function checkSpawn(parent: Member, ref: VisitRef, input: SpawnInput, jobKey: string) {
      const manifest = parent.process.bundle.manifest;
      const name = input.process;
      const hash = manifest.spawns?.[name];
      const child = hash ? closure.get(hash) : undefined;
      if (!hash || !child) {
        throw new SpawnError(`${manifest.name} does not declare "${name}" among its spawns`);
      }
      try {
        startParameters(name, child.bundle.manifest.parameters, input.parameters);
      } catch (error) {
        if (error instanceof ParametersError) throw new SpawnError(error.message);
        throw error;
      }
      const key = groupKey(parent.id, ref);
      const group = groupOf(parent, ref);
      const perState = limit("spawnsPerState", parent.process);
      if (group.members.length + reservedIn(key) >= perState) {
        throw new SpawnError(`${ref.state} may spawn at most ${perState} children`);
      }
      const perRun = limit("instancesPerRun", rootProcess);
      if (members.size + reserved.size >= perRun) {
        throw new SpawnError(`the run may have at most ${perRun} instances`);
      }
      reserved.set(`${parent.id}|${jobKey}`, key);
    }

    /** A new child id of `parent`: never one created, nor one its spawn jobs recorded. */
    function allocate(parent: Member): string {
      const jobs = parent.instance.jobs;
      // The width its process declares for its children's segments (core/layout.ts).
      const width = parent.process.bundle.manifest.childIdWidth;
      for (;;) {
        const number = (childCounts.get(parent.id) ?? 0) + 1;
        childCounts.set(parent.id, number);
        const id = childInstancePath(parent.id, number, width);
        if (!members.has(id) && !jobs?.byHandle(SPAWN_JOB, id)) return id;
      }
    }

    /** Creates the child `id` of `parent`'s visit `ref`, unless it exists: it waits its turn. */
    async function createChild(parent: Member, id: string, input: SpawnInput, ref: VisitRef) {
      if (members.has(id)) return;
      const name = input.process;
      const hash = parent.process.bundle.manifest.spawns?.[name];
      const child = hash ? closure.get(hash) : undefined;
      if (!hash || !child) {
        throw new SpawnError(`${parent.process.bundle.manifest.name} does not declare "${name}"`);
      }
      const number = Number(id.slice(parent.id.length + 1));
      childCounts.set(parent.id, Math.max(childCounts.get(parent.id) ?? 0, number));
      const group = groupOf(parent, ref);
      const parentRef: ParentRef = { instance: parent.id, state: ref.state, visit: ref.visit };
      const childItem = input.item === undefined ? undefined : structuredClone(input.item);
      // Checked by the spawn's step check (checkSpawn); a retry after a crash creates it as is.
      const parameters = startParameters(name, child.bundle.manifest.parameters, input.parameters, {
        check: false,
      });
      const variables = structuredClone({
        ...parameters,
        ...(childItem !== undefined ? { item: childItem } : {}),
      });
      // The spawning state's declared inputs, now: its agents' read-only context (not its data).
      // Its own parameters (and item) win over the parent's values of the same name.
      const spawnInputs = spawnInputsOf(parent, ref.state, new Set(Object.keys(variables)));
      createMember(id, hash, variables, parentRef, childItem, spawnInputs);
      group.members.push(id);
      await bus.emit("instance.started", {
        run,
        instance: id,
        process: name,
        hash,
        variables: structuredClone(variables),
        actor: options.owner,
        parent: parentRef,
        ...(childItem !== undefined ? { item: structuredClone(childItem) } : {}),
        ...(spawnInputs ? { spawnInputs: structuredClone(spawnInputs) } : {}),
      });
      // Its spawning visit ended meanwhile: it never starts.
      if (!group.open) return;
      group.waiting.push(id);
      startWaiting(group);
    }

    /** A child as its spawn job's probe sees it. */
    function childStatus(id: string): "absent" | "running" | ChildEnd {
      const m = members.get(id);
      if (!m) return "absent";
      if (m.status !== "ended") return "running";
      const end = m.end ?? { status: m.frozen?.status, event: m.frozen?.machine.event ?? "" };
      return {
        instance: id,
        process: m.process.bundle.manifest.name,
        ...(end as InstanceEnd),
      };
    }

    /** The job executors of `member`'s instance: the host's, and spawns. */
    const executorsFor = (member: () => Member): Record<string, JobExecutor> => ({
      ...hostExecutors,
      [SPAWN_JOB]: spawnExecutor({
        allocate: () => allocate(member()),
        create: (child, input, by) => createChild(member(), child, input, by),
        settle: (key) => release(member(), key),
        status: childStatus,
      }),
    });

    /** A child ended: the job that spawned it gets its end as its outcome. */
    async function deliverEnd(member: Member, end: ChildEnd) {
      const parent = member.parent && members.get(member.parent.instance);
      const jobs = parent?.instance.jobs;
      const job = jobs?.byHandle(SPAWN_JOB, member.id);
      if (jobs && job) await jobs.complete(job.key, job.digest, { outcome: end });
    }

    /** The members of `top`'s tree not ended yet, the deepest first (siblings in spawn order). */
    const treeOf = (top: Member) =>
      [...members.values()]
        .filter((m) => isWithinInstance(m.id, top.id) && m.status !== "ended")
        .sort((a, b) => instanceDepth(b.id) - instanceDepth(a.id) || compareInstances(a.id, b.id));
    const childrenOf = (m: Member) =>
      [...members.values()].filter((c) => c.parent?.instance === m.id && c.status !== "ended");

    /**
     * The engine's own cancels and stops under way (offering `cancel`, stopping an instance): while
     * any is, no instance of the run waits for its data. Waiting for a child that handled `cancel`
     * (its compensation) is not counted: that child may wait as long as its data says.
     */
    let stopping = 0;
    const stoppingWhile = async <T>(task: () => Promise<T>): Promise<T> => {
      stopping++;
      try {
        return await task();
      } finally {
        stopping--;
      }
    };

    /** Cancels `top` and its descendants: `cancel` offered the deepest first, then stopped. */
    async function cancelTree(top: Member, actor?: Actor) {
      await stoppingWhile(async () => {
        for (const m of treeOf(top)) {
          if (m.status !== "running") continue;
          await pinned(m.id, async () => {
            await wake(m);
            await gate.run(() => m.instance.offerCancel(actor));
          });
        }
      });
      await stopTree(top);
    }

    /** Stops `m` unless its chart handled `cancel`: its children first, then its states exit. */
    async function stopTree(m: Member): Promise<void> {
      if (m.status === "ended") return;
      m.pins = (m.pins ?? 0) + 1;
      try {
        await stopNow(m);
      } finally {
        m.pins = (m.pins ?? 1) - 1;
      }
    }
    async function stopNow(m: Member): Promise<void> {
      if (m.status === "waiting" && m.parent) {
        // It never starts: out of its turn at once, before a sibling's end could start it.
        const group = groups.get(groupKey(m.parent.instance, m.parent));
        if (group) group.waiting = group.waiting.filter((id) => id !== m.id);
      }
      const children = childrenOf(m);
      await wake(m);
      await Promise.all(children.map(stopTree));
      if (m.status === "running" && m.instance.cancelled?.handled) return;
      await Promise.all(children.map((c) => c.finished));
      // It may have ended meanwhile (its instance object is then dropped): nothing to stop.
      if (m.status === "ended") return;
      await stoppingWhile(() => gate.run(() => m.instance.stop()));
    }

    let cancelling = false;
    let terminating = false;
    /** Ends every instance at once, the deepest first, without waiting for the gate. */
    async function terminateRun(actor: Actor | undefined, reason: "requested" | "grace") {
      if (terminating) return;
      terminating = true;
      await bus.emit("run.terminated", {
        run,
        ...(actor ? { actor } : {}),
        reason,
        at: clock.now(),
      });
      // Every instance's unwinding is stored before any runs: a run stopped in the middle goes
      // on with the terminate of every instance on resume.
      const tree = treeOf(root);
      // Kept in memory to the end: a terminate never lets an instance rest.
      for (const m of tree) m.pins = (m.pins ?? 0) + 1;
      for (const m of tree) await wake(m);
      for (const m of tree) await m.instance.beginTerminate();
      for (const m of tree) await m.instance.terminate();
    }

    const snapshotOf = (m: Member): InstanceSnapshot =>
      m.frozen ??
      (m.parked ? { ...structuredClone(m.parked.snapshot), step } : undefined) ?? {
        instance: m.id,
        process: m.process.bundle.manifest.name,
        hash: m.hash,
        step,
        ...m.instance.state(),
        ...(m.parent ? { parent: m.parent } : {}),
        ...(m.item !== undefined ? { item: structuredClone(m.item) } : {}),
        ...(m.spawnInputs ? { spawnInputs: structuredClone(m.spawnInputs) } : {}),
      };
    /** The run's instances in spawn order (the root first), whatever order they loaded in. */
    const snapshot = (): InstanceSnapshot[] =>
      [...members.values()].sort((a, b) => compareInstances(a.id, b.id)).map(snapshotOf);

    /**
     * Loads a parked member back into the hot set: a new instance object resumed from its
     * snapshot (its active visits' handlers run again, its armed triggers are evaluated).
     */
    const wake = (m: Member): Promise<void> => {
      if (!m.parked) return m.waking ?? Promise.resolve();
      m.waking ??= (async () => {
        const parked = m.parked as Parked;
        const state = structuredClone(parked.snapshot);
        m.instance = newInstance(m, structuredClone(state.variables), m.item);
        delete m.parked;
        await m.instance.resume(state);
      })().finally(() => {
        touched(m);
        delete m.waking;
        reschedule(timers, m);
      });
      return m.waking;
    };
    /** Runs `fn` on a running member's instance now, or once it is woken when parked. */
    const reach = (m: Member | undefined, fn: (instance: Instance) => void) => {
      if (m?.status !== "running") return;
      if (!m.parked && !m.waking) return fn(m.instance);
      void wake(m)
        .then(() => fn(m.instance))
        .catch((e) => settle?.reject(e));
    };
    /** The members of the run with running instances, woken when parked. */
    const awake = async (m: Member | undefined): Promise<Member | undefined> => {
      if (m?.status !== "running") return undefined;
      await wake(m);
      return m;
    };

    /**
     * Whether a member may leave the hot set now: a child (the root stays), running, resting
     * (waiting for its data or a person, nothing pending), with no timer, job, cancel, held proposal
     * or running child of its own.
     */
    const parkable = (m: Member, parents: Set<string>, heldFor: Set<string>): boolean => {
      if (m.id === ROOT_INSTANCE || m.status !== "running" || m.parked || m.waking || m.pins)
        return false;
      if (parents.has(m.id) || heldFor.has(m.id)) return false;
      const instance = m.instance;
      if (!instance.activePath().length || instance.cancelled) return false;
      // Its handlers finished and nothing is queued: a form open mid-handler is not a rest.
      if (!instance.handlersDone()) return false;
      if (instance.nextFireAt() !== undefined) return false;
      const pending = ["started", "running", "interrupted"];
      if (instance.jobs?.list().some((r) => pending.includes(r.status))) {
        return false;
      }
      return instance.waitsForData() || waitsForPerson(m);
    };
    /** Moves a member out of the hot set; false when its snapshot is mid-transition. */
    const park = (m: Member): boolean => {
      const state = snapshotOf(m);
      if (state.transition) return false;
      m.parked = {
        snapshot: state,
        records: structuredClone(m.instance.data.list()),
      };
      m.instance = undefined as unknown as Instance;
      touched(m);
      timersChanged(timers, m);
      return true;
    };
    /** Parks every member that may leave the hot set, once the run rests between commits. */
    let sweepQueued = false;
    const sweep = () => {
      if (!hotSet || sweepQueued) return;
      sweepQueued = true;
      setTimeout(() => {
        sweepQueued = false;
        sweepNow();
      }, 0);
    };
    /** The sweep itself, when the run rests between commits. */
    const sweepNow = () => {
      if (!hotSet || stopping > 0 || gate.isBusy || entering > 0 || !live.has(run)) return;
      const parents = new Set<string>();
      for (const m of members.values()) {
        if (m.status === "running" && m.parent) parents.add(m.parent.instance);
      }
      const heldFor = new Set(gate.held.map((h) => h.instance));
      for (const m of members.values()) {
        if (parkable(m, parents, heldFor)) park(m);
        else if (
          m.status === "ended" &&
          m.id !== ROOT_INSTANCE &&
          !m.parked &&
          !m.frozen &&
          !m.pins
        ) {
          // An ended child keeps only its snapshot, as plain data: read on request.
          m.parked = { snapshot: snapshotOf(m), records: [] };
          m.instance = undefined as unknown as Instance;
          timersChanged(timers, m);
        }
      }
    };

    const runningMember = (instance: string) => {
      const member = members.get(instance);
      return member?.status === "running" ? member : undefined;
    };
    /** Runs an act on an instance of the run, keeping it in the hot set until the act is done. */
    const pinned = async <T>(instance: string, act: () => Promise<T>): Promise<T> => {
      const m = members.get(instance);
      if (m) m.pins = (m.pins ?? 0) + 1;
      try {
        return await act();
      } finally {
        if (m) m.pins = (m.pins ?? 1) - 1;
        sweep();
      }
    };
    /** A running member, woken when parked: what acts on its instance reach it through this. */
    const hotMember = (instance: string) => awake(members.get(instance));
    /** A record of a running member's state data (its parked copy while it is out). */
    const recordAt = (address: DataAddress): StateDataRecord | undefined => {
      const m = runningMember(address.instance);
      if (!m) return undefined;
      if (m.parked) {
        return m.parked.records.find((r) => r.state === address.state && r.key === address.key);
      }
      return m.instance.data.get(address.state, address.key);
    };
    const target = { run, process: rootProcess.bundle.manifest.name };
    const mayAnswer = async (address: DataAddress, actor: Actor) => {
      const record = recordAt(address);
      const addressee = record?.type === "request" ? record.request.addressee : undefined;
      return admits(policy, target, addressee, actor);
    };
    const notWritable = (actor: Actor): DataOutcome => ({
      accepted: false,
      refusal: "not-writable",
      detail: `${actor.kind}:${actor.id} may not answer it`,
    });
    const gone = (address: DataAddress): DataOutcome => ({
      accepted: false,
      refusal: "gone",
      detail: `no state ${address.state} in ${address.instance}`,
    });
    /**
     * After a data write: the triggers it woke are evaluated, and the proposals they made commit
     * (unless the gate holds them).
     */
    const settleData = async (member: Member) => {
      await member.instance.settled();
      await gate.run(async () => {});
    };
    const runDataOf: RunData = {
      list: () =>
        [...members.values()].flatMap((m) =>
          m.status === "running"
            ? (m.parked?.records ?? m.instance.data.list()).map((record) => ({
                instance: m.id,
                record,
              }))
            : [],
        ),
      hasOpenRequest: () => asking.any(),
      async answer(address, write, actor, answerOptions = {}) {
        const member = await hotMember(address.instance);
        if (!member) return gone(address);
        const forms = member.instance.data;
        const early = forms.check(address.state, address.key, write);
        if (early) return early;
        const { by } = answerOptions;
        if (by) {
          if (!(await allowed(by, "run.change", target, `answer as ${actor.kind}:${actor.id}`))) {
            return notWritable(by);
          }
        } else if (!(await mayAnswer(address, actor))) {
          await refuse(
            actor,
            "run.answer",
            target,
            "not among the request's addressees, or no run.answer",
          );
          return notWritable(actor);
        } else {
          await report(true, actor, "run.answer", target);
        }
        // The answer is a data write: the first one written wins (forms.ts), then it is recorded,
        // then the triggers watching it run and their proposals commit.
        const answered = async (recorded: AnswerWrite, uploadedBy?: Record<string, Actor>) => {
          const key = answerKey(address.instance, address);
          if (by) answeringAs.set(key, by);
          try {
            const outcome = await forms.answer(
              address.state,
              address.key,
              recorded,
              actor,
              uploadedBy,
            );
            if (outcome.accepted) await settleData(member);
            return outcome;
          } finally {
            if (by) answeringAs.delete(key);
          }
        };
        const record = forms.get(address.state, address.key);
        if (record?.type === "request" && record.request.kind === "files") {
          const key = answerKey(address.instance, address);
          if (committingFiles.has(key)) {
            return {
              accepted: false,
              refusal: "stale",
              detail: `${address.key} is being answered`,
            };
          }
          if (write.action === "decline") {
            const outcome = await answered(write);
            if (outcome.accepted) await uploads.drop(run, address);
            return outcome;
          }
          const stale = forms.check(address.state, address.key, write);
          if (stale) return stale;
          // Moving uploads into the instance's inputs takes time: one files answer at a time per
          // request, from its check to its write, so a losing answer never moves its files over
          // the winner's.
          committingFiles.add(key);
          // The named uploads move into the instance's inputs; the answer holds their references.
          try {
            const named = await uploads.named(run, address, write.value.files as unknown[]);
            const { files, uploadedBy } = await uploads.commitTo(run, address.key, named);
            return await answered(
              { action: "accept", value: { ...write.value, files } },
              uploadedBy,
            );
          } catch (error) {
            if (!(error instanceof FileTransferError)) throw error;
            return { accepted: false, refusal: "invalid", detail: error.message };
          } finally {
            committingFiles.delete(key);
          }
        }
        return answered(write);
      },
      check(address, write) {
        const member = runningMember(address.instance);
        if (!member) return gone(address);
        if (member.parked) {
          // Out of the hot set: what its records tell; the answer itself checks the rest.
          const record = recordAt(address);
          if (record?.type !== "request") return gone(address);
          if (record.request.status !== "open") {
            return { accepted: false, refusal: "stale", detail: `${address.key} is not open` };
          }
          return undefined;
        }
        return member.instance.data.check(address.state, address.key, write);
      },
      async draft(address, draft, actor) {
        const member = await hotMember(address.instance);
        if (!member) return gone(address);
        if (!(await mayAnswer(address, actor))) return notWritable(actor);
        return member.instance.data.draft(address.state, address.key, draft, actor);
      },
      async run(address, action, input, actor) {
        if (!(await allowed(actor, "run.answer", target))) return notWritable(actor);
        const member = await hotMember(address.instance);
        if (!member) return gone(address);
        const outcome = await member.instance.data.run(
          address.state,
          address.key,
          action,
          input,
          actor,
        );
        if (outcome.accepted) await settleData(member);
        return outcome;
      },
      mayAnswer,
    };
    // Acts on a request or an action keep their instance hot until they are done.
    runData.set(run, {
      ...runDataOf,
      answer: (address, ...rest) =>
        pinned(address.instance, () => runDataOf.answer(address, ...rest)),
      draft: (address, ...rest) =>
        pinned(address.instance, () => runDataOf.draft(address, ...rest)),
      run: (address, ...rest) => pinned(address.instance, () => runDataOf.run(address, ...rest)),
    });

    /** Each member's next fire time (none while it is not running in the hot set). */
    const memberAlarms = new Earliest<Member>();
    const timeOf = (m: Member) =>
      m.status === "running" && !m.parked && !m.waking ? m.instance.nextFireAt() : undefined;
    const timers: RunTimers = {
      next: () => memberAlarms.at(timeOf),
      changed(member) {
        if (member) memberAlarms.changed(member);
        else for (const m of members.values()) memberAlarms.changed(m);
      },
      due: (now) =>
        [...members.values()].flatMap((m) =>
          m.status === "running" && !m.parked && !m.waking
            ? m.instance.dueTimers(now).map((timer) => ({
                instance: m.id,
                timer,
                fire: (firedAt: number) => m.instance.fire(timer, firedAt),
                changed: () => timersChanged(timers, m),
              }))
            : [],
        ),
    };
    timerRuns.add(timers);
    /** Lets go of the run: what it ended, or `release` dropped it (one list for both). */
    const forget = () => {
      for (const map of [
        live,
        heldOf,
        oneOf,
        wakers,
        restsOf,
        waiting,
        workingOf,
        busyRuns,
        jobTables,
      ]) {
        map.delete(run);
      }
      runData.delete(run);
      handles.delete(run);
      uploaders.delete(run);
      releasers.delete(run);
      timerRuns.delete(timers);
      runAlarms.delete(timers);
      reschedule();
    };
    releasers.set(run, forget);

    uploaders.set(run, async (upload, content, actor) => {
      const { address } = upload;
      const record = recordAt(address);
      if (record?.type !== "request" || record.request.status !== "open") {
        throw new FileTransferError("gone", `no open request ${address.key} in ${address.state}`);
      }
      const request = record.request;
      const property = request.schema.properties[upload.field];
      if (request.kind !== "files" || property?.type !== "array") {
        throw new FileTransferError("invalid", `${upload.field} of ${address.key} takes no files`);
      }
      if (!(await mayAnswer(address, actor))) {
        throw new FileTransferError("not-writable", `${actor.kind}:${actor.id} may not answer it`);
      }
      return uploads.stage(upload, request, content, actor);
    });

    const root = createMember(ROOT_INSTANCE, options.hash, options.variables);
    live.set(run, snapshot);
    wakers.set(run, (id, act) =>
      pinned(id, async () => {
        await hotMember(id);
        return act();
      }),
    );
    oneOf.set(run, (id) => {
      const m = members.get(id);
      return m && snapshotOf(m);
    });
    /** Whether a member's state data waits for someone: an open request, an action not yet run. */
    const waitsForPerson = (m: Member) =>
      m.instance.data
        .list()
        .some(
          (r) =>
            (r.type === "request" && r.request.status === "open") ||
            (r.type === "view" && Object.values(r.actions ?? {}).some((a) => a.run === undefined)),
        );
    restsOf.set(run, () => {
      if (stopping > 0 || gate.isBusy || entering > 0) return false;
      const parents = new Set<string>();
      for (const m of members.values()) {
        if (m.status === "running" && m.parent) parents.add(m.parent.instance);
      }
      for (const m of members.values()) {
        if (m.status !== "running" || m.parked) continue;
        if (m.waking) return false;
        if (m.instance.jobs?.starting) return false;
        if (m.instance.busy) return false;
        if (!m.instance.activePath().length) continue;
        if (parents.has(m.id) || m.instance.waitsForData() || waitsForPerson(m)) continue;
        return false;
      }
      // A run found resting leaves only its hot set in memory (what a host awaiting it sees).
      sweepNow();
      return true;
    });
    heldOf.set(run, () =>
      [...members.values()].filter((m) => m.status === "running" && !m.parked).map((m) => m.id),
    );
    jobTables.set(run, (instance) => {
      const m = members.get(instance);
      return m?.status === "running" && !m.parked && !m.waking ? m.instance.jobs : undefined;
    });
    busyRuns.set(
      run,
      () =>
        stopping > 0 ||
        gate.isBusy ||
        entering > 0 ||
        [...members.values()].some(
          (m) => !!m.waking || (m.status === "running" && !m.parked && !!m.instance.jobs?.starting),
        ),
    );
    workingOf.set(run, () =>
      [...members.values()]
        .filter(
          (m) =>
            m.status === "running" &&
            !m.parked &&
            (m.waking ||
              m.instance.jobs?.starting ||
              m.instance.jobs?.inFlightCount ||
              m.instance.busy) &&
            // Blocked on a person: a call waits for one of its forms to close. A form merely open
            // beside the work (an action offered, a form the call does not wait for) is not.
            !m.instance.data.awaiting,
        )
        .map((m) => m.id),
    );
    waiting.set(run, () =>
      // A cancel the engine started (a spawning state's exit, a run's cancel) is not waiting.
      stopping > 0 || gate.isBusy || entering > 0
        ? []
        : [...members.values()]
            .filter((m) => m.status === "running" && (!!m.parked || m.instance.waitsForData()))
            .map((m) => m.id),
    );
    if (options.resume) {
      await resumeMembers(options.resume.snapshot, options.resume.undelivered);
    } else {
      const carried = options.continuedFrom
        ? await carryOver(options.continuedFrom, run)
        : undefined;
      await bus.emit("instance.started", {
        ...(options.continuedFrom ? { continuedFrom: options.continuedFrom, carried } : {}),
        run,
        instance: ROOT_INSTANCE,
        process: rootProcess.bundle.manifest.name,
        hash: options.hash,
        variables: structuredClone(options.variables),
        actor: options.owner,
        pinned: [...closure.keys()],
        ...(options.agents ? { agents: structuredClone(options.agents) } : {}),
      });
      root.status = "running";
      touched(root);
      await root.instance.start((visits) =>
        bus.emit("step", {
          run,
          instance: ROOT_INSTANCE,
          step: 0,
          event: "",
          visits,
          source: "start",
          from: [],
          to: root.instance.activePath(),
        }),
      );
    }

    /**
     * Rebuilds the run's instances from their snapshots, then restarts them: active visits run
     * again (their spawn calls get back the children spawned before), waiting children wait.
     */
    async function resumeMembers(snapshots: InstanceSnapshot[], undelivered: string[]) {
      const sorted = [...snapshots].sort((a, b) => compareInstances(a.instance, b.instance));
      const byId = new Map(sorted.map((s) => [s.instance, s]));
      /** Whether the visit that spawned a child is still active in its parent. */
      const spawningVisitActive = (ref: ParentRef) => {
        const parent = byId.get(ref.instance);
        return (
          parent?.status === "running" &&
          parent.machine.path.includes(ref.state) &&
          parent.visits[ref.state] === ref.visit
        );
      };
      const running: Array<[Member, InstanceSnapshot]> = [];
      /** Running children whose spawning visit had ended: cancelled once resumed. */
      const orphans: Member[] = [];
      for (const s of sorted) {
        const member =
          s.instance === ROOT_INSTANCE
            ? root
            : createMember(
                s.instance,
                s.hash,
                structuredClone(s.variables),
                s.parent,
                s.item,
                s.spawnInputs && structuredClone(s.spawnInputs),
              );
        if (s.parent) {
          const number = Number(s.instance.slice(s.parent.instance.length + 1));
          childCounts.set(
            s.parent.instance,
            Math.max(childCounts.get(s.parent.instance) ?? 0, number),
          );
          const parent = members.get(s.parent.instance) as Member;
          const group = groupOf(parent, s.parent);
          group.members.push(s.instance);
          if (s.status !== "running") {
            member.status = "ended";
            member.frozen = s;
            touched(member);
            const end = { status: s.status, event: s.machine.event ?? "" } as InstanceEnd;
            member.settle({ instance: s.instance, process: s.process, ...end });
          } else if (hasStarted(s)) {
            group.running++;
            running.push([member, s]);
            // Stopped before its spawning state's exit cancelled it (statewalker-fsm#106).
            if (!spawningVisitActive(s.parent)) orphans.push(member);
          } else if (spawningVisitActive(s.parent)) {
            group.waiting.push(s.instance);
          } else {
            // Its spawning visit ended before its turn came: it never starts.
            group.open = false;
          }
        } else {
          running.push([member, s]);
        }
      }
      for (const [member] of running) {
        member.status = "running";
        touched(member);
      }
      // A transition a run stopped in the middle of (a commit's exits, a terminate, an unhandled
      // cancel) is finished after every other instance resumed, the deepest first: an exit that
      // cancels a child finds it resumed (statewalker-root#695).
      const unwinding = running
        .filter(([, s]) => s.transition !== undefined)
        .sort(
          ([a], [b]) => instanceDepth(b.id) - instanceDepth(a.id) || compareInstances(a.id, b.id),
        );
      for (const [member, s] of running) {
        if (!unwinding.some(([m]) => m === member)) await member.instance.resume(s);
      }
      for (const [member, s] of unwinding) await member.instance.resume(s);
      for (const member of members.values()) {
        const parent = member.parent && members.get(member.parent.instance);
        if (parent && member.frozen?.status === "failed" && undelivered.includes(member.id)) {
          parent.instance.childFailed(member.parent as ParentRef, {
            child: member.id,
            process: member.frozen.process,
            event: member.frozen.machine.event ?? "",
          });
        }
      }
      for (const group of groups.values()) startWaiting(group);
      // The cancel their spawning state's exit queued, run again (the topmost of each tree).
      for (const orphan of orphans) {
        const above = orphan.parent && members.get(orphan.parent.instance);
        if (above && orphans.includes(above)) continue;
        void cancelTree(orphan).catch((e) => settle?.reject(e));
      }
      // Timers came back with the snapshots: overdue ones fire now, in fireAt order.
      reschedule(timers);
      // A cancel not finished when the run stopped goes on: unhandled instances stop (from the
      // topmost of each cancelled tree); handled ones go on with their compensation.
      const stopping = (m: Member | undefined) =>
        m?.status === "running" && !m.parked && m.instance.cancelled?.handled === false;
      for (const m of members.values()) {
        if (stopping(m) && !stopping(m.parent && members.get(m.parent.instance))) {
          void stopTree(m).catch((e) => settle?.reject(e));
        }
      }
    }

    /**
     * Runs a debugger's change of a running instance between commits. Its error is returned to
     * the caller, not to the gate (where it would fail the whole run).
     */
    const change = async (instance: string, task: (member: Member) => Promise<void>) => {
      // Kept hot, and woken before the gate: its resume may propose, which waits for the gate.
      const result = await pinned(instance, async () => {
        await hotMember(instance);
        return gate.run(async () => {
          const member = runningMember(instance);
          if (!member) return { error: new RunChangeError(`no running instance ${instance}`) };
          try {
            await task(member);
            return undefined;
          } catch (error) {
            return { error };
          }
        });
      });
      if (result) throw result.error;
    };

    const runHandle: RunHandle = {
      id: run,
      owner: options.owner,
      activePath: () => root.instance.activePath(),
      snapshot,
      finished,
      control: {
        get isHeld() {
          return gate.isHeld;
        },
        get held() {
          return gate.held;
        },
        hold: () => gate.hold(),
        release: () => gate.release(),
        step: (which) => gate.step(which),
        intercept: (interceptor) => gate.intercept(interceptor),
        onHeld: (listener) => gate.onHeld(listener),
        force: (event, { actor, facts, instance = ROOT_INSTANCE }) =>
          pinned(instance, async () => {
            const member = await hotMember(instance);
            if (!member) throw new RunChangeError(`no running instance ${instance}`);
            return gate.force(member.instance, event, actor, facts);
          }),
        fire: (instance, timer, { actor }) =>
          pinned(instance, async () => {
            const member = await hotMember(instance);
            if (!member) throw new RunChangeError(`no running instance ${instance}`);
            const proposal = member.instance.firingNow(timer, actor, clock.now());
            return gate.commitNow(member.instance, proposal);
          }),
        move: (instance, path, { actor }) =>
          change(instance, (member) => member.instance.move(path, actor)),
        edit: (instance, changes, { actor }) =>
          change(instance, async (member) => {
            const { files } = await member.instance.edit(changes);
            await bus.emit("data.edited", {
              run,
              instance,
              actor,
              at: clock.now(),
              ...(files.length ? { files } : {}),
            });
          }),
      },
      async cancel({ actor, grace }) {
        if (!(await allowed(actor, "run.cancel", target))) {
          throw new AccessDeniedError(`${actor.kind}:${actor.id} may not cancel run ${run}`);
        }
        if (!cancelling && !root.instance.cancelled && root.status === "running") {
          cancelling = true;
          root.instance.armGrace(clock.now() + (grace ?? cancelGrace));
          void cancelTree(root, actor).catch((e) => settle?.reject(e));
        }
        return finished;
      },
      async notify(keys, { instance = ROOT_INSTANCE } = {}) {
        const member = await hotMember(instance);
        if (!member) throw new RunChangeError(`no running instance ${instance}`);
        member.instance.notify(keys);
      },
      async sendEvent(event, { actor, instance = ROOT_INSTANCE }) {
        if (!(await allowed(actor, "run.answer", target))) {
          throw new AccessDeniedError(
            `${actor.kind}:${actor.id} may not send events to run ${run}`,
          );
        }
        const member = await hotMember(instance);
        if (!member) throw new RunChangeError(`no running instance ${instance}`);
        await member.instance.sendEvent(event);
      },
      async terminate({ actor }) {
        if (!(await allowed(actor, "run.terminate", target))) {
          throw new AccessDeniedError(`${actor.kind}:${actor.id} may not terminate run ${run}`);
        }
        await terminateRun(actor, "requested");
        return finished;
      },
    };
    if (live.has(run)) handles.set(run, runHandle);
    return runHandle;
  }

  /** Run ids a start is using and has not launched yet: two starts never share one. */
  const starting = new Set<string>();

  async function start(start: StartOptions): Promise<RunHandle> {
    const run = start.runId ?? crypto.randomUUID();
    if (!isRunId(run)) throw new RunIdError(run, "is not a valid run id");
    // Reserved before the first await, so a parallel start of the same id is refused.
    if (live.has(run) || starting.has(run))
      throw new RunIdError(run, "is taken by an existing run");
    starting.add(run);
    try {
      return await startReserved(run, start);
    } finally {
      starting.delete(run);
    }
  }

  async function startReserved(run: string, start: StartOptions): Promise<RunHandle> {
    const process = await loader.load(start.process);
    const name = process.bundle.manifest.name;
    if (!(await allowed(start.actor, "process.start", { process: name }))) {
      throw new AccessDeniedError(`${start.actor.kind}:${start.actor.id} may not start ${name}`);
    }
    // Every start's parameters, wherever it comes from (statewalker-fsm#218, #309); a continuation
    // carries its run's variables over as they were, so only the defaults are filled in.
    const variables = startParameters(name, process.bundle.manifest.parameters, start.parameters, {
      check: !start.continuedFrom,
    });
    // A run is never started over another: its repository and history would be overwritten.
    if (
      live.has(run) ||
      (await runStore.files.exists(runFolder(run))) ||
      (await runStore.files.exists(runIndexPath(run)))
    ) {
      throw new RunIdError(run, "is taken by an existing run");
    }
    return launch({
      run,
      owner: start.actor,
      hash: start.process,
      variables,
      layers: start.layers,
      ...(start.agents ? { agents: start.agents } : {}),
      ...(start.paused ? { paused: true } : {}),
      ...(start.continuedFrom ? { continuedFrom: start.continuedFrom } : {}),
    });
  }

  /**
   * Carries a run's root data and shared data into its continuation, before its start commit;
   * resolves the paths written, relative to the new run's folder.
   */
  async function carryOver(from: string, to: string): Promise<string[]> {
    const paths: string[] = [];
    const areas: Array<[string, (path: string) => string]> = [
      [dataFolder(from, ROOT_INSTANCE), (path) => dataPath(ROOT_INSTANCE, path)],
      [sharedFolder(from), (path) => sharedFilePath(path)],
    ];
    for (const [folder, inRun] of areas) {
      if (!(await runStore.files.exists(folder))) continue;
      for await (const entry of runStore.files.list(folder, { recursive: true })) {
        if (entry.kind !== "file") continue;
        const path = inRun(entry.path.slice(folder.length + 1));
        await runStore.files.write(runFilePath(to, path), runStore.files.read(entry.path));
        paths.push(path);
      }
    }
    return paths.sort();
  }

  async function resume(options: ResumeOptions): Promise<RunHandle> {
    const root = options.snapshot.find((s) => s.instance === ROOT_INSTANCE);
    if (!root) throw new Error(`run ${options.run} has no root instance in its snapshot`);
    if (root.status !== "running") {
      throw new Error(`run ${options.run} has ended (${root.status}): it cannot be resumed`);
    }
    return launch({
      run: options.run,
      owner: options.owner,
      hash: root.hash,
      variables: structuredClone(root.variables),
      layers: options.layers,
      ...(options.agents ? { agents: options.agents } : {}),
      ...(options.paused ? { paused: true } : {}),
      ...(options.continuedFrom ? { continuedFrom: options.continuedFrom } : {}),
      resume: {
        snapshot: options.snapshot,
        shared: options.shared ?? {},
        undelivered: options.undelivered ?? [],
      },
    });
  }

  const engine: Engine = {
    ports,
    bus,
    start,
    resume,
    snapshot: (run) => live.get(run)?.(),
    held: (run) => heldOf.get(run)?.() ?? [],
    instance: (run, instance) => oneOf.get(run)?.(instance),
    rests: (run) => restsOf.get(run)?.() ?? true,
    waitingForData: (run) => waiting.get(run)?.() ?? [],
    working: (run) => workingOf.get(run)?.() ?? [],
    isBusy: (run) => busyRuns.get(run)?.() ?? false,
    async deliverJob(run, delivery) {
      const deliver = async () => {
        const jobs = jobTables.get(run)?.(delivery.instance);
        if (!jobs) return false;
        const { instance: _instance, key, digest, ...result } = delivery;
        return jobs.complete(key, digest, result as { outcome: unknown } | { error: string });
      };
      const waker = wakers.get(run);
      return waker ? waker(delivery.instance, deliver) : deliver();
    },
    data: (run) => runData.get(run),
    async uploadFile(upload, content, actor) {
      const uploader = uploaders.get(upload.run);
      if (!uploader) throw new FileTransferError("gone", `run ${upload.run} is not live here`);
      return uploader(upload, content, actor);
    },
    expireUploads: () => uploads.expire(),
    handle: (run) => handles.get(run),
    release(run) {
      const release = releasers.get(run);
      if (!release || busyRuns.get(run)?.() || handles.get(run)?.control.held.length) return false;
      release();
      return true;
    },
    allowed,
  };
  for (const extension of options.extensions ?? []) extension(engine);
  return engine;
}
