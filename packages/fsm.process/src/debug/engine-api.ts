// The engine API (ADR engine-api-and-ui-projection): the engine's objects (processes, runs,
// instances, state data, history, files, Run control) and the operations on them, for programs
// that inspect or control the engine. Every call carries an actor, checked against the access
// policy; refusals throw an AccessDeniedError and go to the host's audit. In process, call it
// directly or bind an actor with `as(actor)`; over webrun-rpc, see adapters/wire.
import {
  AccessDeniedError,
  type AccessTarget,
  type Act,
  type Actor,
  type AgentBinding,
  type AgentScript,
  type AnswerWrite,
  type DataAddress,
  type DataEdit,
  type DataOutcome,
  dataFolder,
  dataPath,
  type Engine,
  type EngineEvents,
  type InstanceMigration,
  type InstanceSnapshot,
  instanceOfFolder,
  instancePathProblem,
  instancesFolder,
  isInstancePath,
  isRunId,
  type JobBranchPolicy,
  type JsonSchema,
  jobBranchPolicy,
  jobStore,
  type MigrationPlan,
  type MigrationProblem,
  notAnInstancePath,
  type ProcessBundle,
  type ProcessLibrary,
  type ProcessState,
  planMigration,
  ROOT_INSTANCE,
  type RunData,
  type RunHandle,
  RunIdError,
  runFilePath,
  runFolder,
  type StateDataItem,
  utf8Text,
} from "../core/index.ts";
import {
  type AlternativeOf,
  ArchivedRunError,
  HISTORY_QUERY_LIMITS,
  type History,
  type HistoryEntry,
  type HistoryQueryLimits,
  type HistoryQueryResult,
  isStamp,
  type NamedHistoryQuery,
  narrowLimits,
  type RunIndexEntry,
  type RunStatus,
  readIndexEntry,
} from "../history/index.ts";
import type { Breakpoint, BreakpointState } from "./breakpoints.ts";
import { createEndedRuns, restoredRuns } from "./ended-runs.ts";
import { createQueryFacts, type QueryFactsOptions } from "./query-facts.ts";
import type { RunControlState, SharedRunControl, StepRequest } from "./run-control.ts";
import { resumeWithRunControl, runControlsOf } from "./run-controls.ts";
import {
  type GroupedTimeline,
  groupTimeline,
  type InstanceInfo,
  type RunTreeNode,
  type RunTreeOptions,
  runTree,
} from "./run-tree.ts";
import {
  DebugSessions,
  type DebugSessionView,
  focusedProcess,
  type SessionChanges,
  type SessionWindow,
  sessionReader,
} from "./sessions.ts";
import { type HistoryPage, type TimelineVisit, windowTimeline } from "./timeline.ts";
import { createVisitIndex } from "./visit-index.ts";

/** A run as the engine API shows it. */
export type RunInfo = {
  run: string;
  /** The root process: its name and definition hash. */
  process: string;
  hash: string;
  owner: Actor;
  status: RunStatus;
  startedAt?: number;
  endedAt?: number;
  /** The last history entry of its last checkpoint the run index holds. */
  stamp?: string;
  /** True while an engine of this API advances it. */
  live: boolean;
  /** An alternative's origin: the run it restarted from, and the step it restarted at. */
  alternativeOf?: Pick<AlternativeOf, "run" | "stamp">;
  /**
   * Archived off the run store (statewalker-fsm#451): when, where in the archive store, and the
   * bundle's bytes. It is read again once reloaded ({@link EngineApi.reload}).
   */
  archived?: { at: number; path: string; bytes: number };
};

/** Restart from here: where, as which run, with which agents. */
export type RestartRequest = {
  /** A stamp of the run's history; the alternative starts at the last step at or before it. */
  at: string;
  /** The alternative's run id (a new one when absent). */
  runId?: string;
  /**
   * `recorded` (the default): agent states replay the original's results through the host's
   * `recorded` adapter, and call no agent; `live`: they call agents, bound as in the original.
   */
  agents?: "recorded" | "live";
  /**
   * How it takes the original's jobs, by kind (`live` by default: a job runs again unless its
   * outcome was recorded before the point; `recorded`: the original's outcomes are copied).
   */
  jobs?: JobBranchPolicy;
  /** Starts it paused (`run.control` too): its proposals wait for a debugger. */
  paused?: boolean;
};

export type StartRequest = {
  /** A published process: its name (the newest version) or a definition hash. */
  process: string;
  parameters?: Record<string, unknown>;
  runId?: string;
  /** Starts it paused (`run.control` too): its first proposals wait for a debugger. */
  paused?: boolean;
};

export type HistoryQuery = {
  /** Entries after this stamp; from the first when absent. */
  since?: string;
  /** At most this many entries. */
  limit?: number;
  /** One instance's entries only. */
  instance?: string;
};

/** A published process's definition, as a Start form and a chart view need it. */
export type ProcessDefinition = {
  name: string;
  hash: string;
  version: number;
  description: string;
  /** The JSON Schema of its parameters. */
  parameters?: JsonSchema;
  /** Its chart (`process.fsm.json`). */
  chart: ProcessState;
  /** The processes it may spawn, by name, each with its pinned hash. */
  spawns: Record<string, string>;
};

/** A migration asked for (statewalker-root#663). */
export type MigrationRequest = {
  /** The new process: a published name (its newest version) or a root definition hash. */
  to: string;
  /** An agent-written script to apply too; `migrate` applies it only for a person. */
  script?: AgentScript;
  /** On a dry run that leaves problems: ask the host's migration agent for a script. */
  agent?: boolean;
};

/** What a migration does, or would do, to a run: its dry run's result. */
export type MigrationReport = {
  run: string;
  /** The root's definition hashes, before and after. */
  from: string;
  to: string;
  /** The run already runs `to`: nothing to do. */
  same: boolean;
  /** No problem: it applies. */
  clean: boolean;
  problems: MigrationProblem[];
  instances: Array<
    Pick<
      InstanceMigration,
      "instance" | "process" | "from" | "to" | "scripts" | "remap" | "path" | "withdrawn"
    >
  >;
  /** The script the host's migration agent proposed, for a person to approve. */
  proposal?: AgentScript;
};

/** A migration refused: its dry run left problems. */
export class MigrationError extends Error {
  readonly report: MigrationReport;
  constructor(report: MigrationReport) {
    super(
      `run ${report.run} cannot migrate: ${report.problems.map((p) => `${p.instance}: ${p.message}`).join("; ")}`,
    );
    this.name = "MigrationError";
    this.report = report;
  }
}

/** The host's migration agent: given a dry run's problems, it proposes a script. */
export type MigrationAgent = (request: {
  run: string;
  from: string;
  to: string;
  problems: MigrationProblem[];
  instances: InstanceSnapshot[];
}) => Promise<AgentScript>;

export type EngineApiOptions = {
  /** Instances in focus a Debug session's view gives at most (`SESSION_INSTANCES`, #279). */
  sessionInstances?: number;
  /** The host's migration agent, asked on a dry run with `agent` (statewalker-root#663). */
  migrationAgent?: MigrationAgent;
  engine: Engine;
  history: History;
  /** The process library: publish and start by name need it. */
  library?: ProcessLibrary;
  /** The host's limits of a history query (`HISTORY_QUERY_LIMITS` for the ones not given). */
  queryLimits?: Partial<HistoryQueryLimits>;
  /** The facts kept between history queries (statewalker-fsm#348): their budget. */
  queryFacts?: QueryFactsOptions;
  /**
   * How the host starts a run (taking its lease, hosting it); `engine.start` when absent. It must
   * end in `engine.start`, which checks the act.
   */
  start?(actor: Actor, request: StartRequest & { hash: string }): Promise<RunHandle>;
  /**
   * How the host resumes a run it did not advance yet (taking its lease, hosting it): it runs
   * `prepare` (which writes the run) once the run is its own, then resumes it through history.
   * `history.resume` after `prepare` when absent.
   */
  resume?(
    actor: Actor,
    run: string,
    options: { paused?: boolean; prepare(): Promise<void> },
  ): Promise<RunHandle>;
  /**
   * Told once `run` was archived (`archived`) or reloaded into the run store: a run object takes
   * its run back after a reload, and tells the run directory (statewalker-fsm#451).
   */
  archiveChanged?(run: string, archived: boolean): void | Promise<void>;
};

export type EngineApi = {
  /** Adds bundles to the library (`process.publish`); never removes. Resolves the new hashes. */
  publish(actor: Actor, bundles: ProcessBundle[]): Promise<{ added: string[] }>;
  /** The library's processes the actor may start (`process.start` for each). */
  processes(actor: Actor): Promise<Array<{ name: string; hashes: string[] }>>;
  /**
   * A process's definition: a published name (its newest) or hash (`process.start`), or, with
   * `run`, a hash of that run's pinned closure (`run.read` on the run).
   */
  definition(actor: Actor, process: string, options?: { run?: string }): Promise<ProcessDefinition>;
  /** Starts a run of a published process (`process.start`); the actor owns it. */
  start(actor: Actor, request: StartRequest): Promise<RunInfo>;
  /** The runs of the run index the actor may read (`run.read`), filtered by `query`. */
  runs(
    actor: Actor,
    query?: { status?: RunStatus; pinned?: string; owner?: Actor },
  ): Promise<RunInfo[]>;
  /** A run (`run.read`). */
  run(actor: Actor, run: string): Promise<RunInfo>;
  /**
   * Opens a stopped run (`run.control`): this engine resumes it where its history ends, through
   * the host's resume (which takes the run's lease), paused when asked. A run this engine already
   * advances is given as it is (paused when asked). A run that ended is refused (`RangeError`).
   */
  open(actor: Actor, run: string, options?: { paused?: boolean }): Promise<RunInfo>;
  /** A run's history entries after a stamp, in a window (`run.read`). */
  history(actor: Actor, run: string, query?: HistoryQuery): Promise<HistoryPage>;
  /**
   * A named query over a run's history (`run.read`, statewalker-root#647): the instances alive at
   * a stamp, the visits of a state, the last write of a variable. It runs within the host's
   * history query limits, which `limits` may narrow; past one it throws a
   * `HistoryQueryLimitError`.
   */
  query<Q extends NamedHistoryQuery>(
    actor: Actor,
    run: string,
    query: Q,
    limits?: Partial<HistoryQueryLimits>,
  ): Promise<HistoryQueryResult<Q>>;
  /** A run's instances: live, as they are now; else at the run's last entry (`run.read`). */
  instances(actor: Actor, run: string): Promise<InstanceSnapshot[]>;
  /**
   * The run tree (`run.read`): the children one spawning state spawned of one process grouped and
   * summed up, the groups `expand` names expanded a page of members at a time.
   */
  runTree(actor: Actor, run: string, options?: RunTreeOptions): Promise<RunTreeNode>;
  /**
   * Every instance's process, definition, status, parent and active path (`run.read`), now or at
   * the stamp `at` (#279): what the run tree and the chart's tokens need, without the instances'
   * data. An ended run's comes from its ended-instances summary.
   */
  instanceIndex(actor: Actor, run: string, options?: { at?: string }): Promise<InstanceInfo[]>;
  /** A live run's Run control (`run.debug`). */
  control(actor: Actor, run: string): Promise<RunControlState>;
  /** Pauses a live run (`run.control`): proposals wait from now on. */
  pause(actor: Actor, run: string): Promise<RunControlState>;
  /** Continues a paused live run (`run.control`). */
  continue(actor: Actor, run: string): Promise<RunControlState>;
  /** Commits one held proposal of a paused live run (`run.control`): into, over or out. */
  step(actor: Actor, run: string, request?: StepRequest): Promise<RunControlState>;
  /** A live run's state data: what its active states show, ask and offer (`run.read`). */
  stateData(actor: Actor, run: string): Promise<StateDataItem[]>;
  /**
   * Answers an open request (`run.answer` and the request's addressee), or, with `as`, answers
   * as someone else (`run.change`: recorded with both).
   */
  answer(
    actor: Actor,
    run: string,
    address: DataAddress,
    write: AnswerWrite,
    options?: { as?: Actor },
  ): Promise<DataOutcome>;
  /** Commits an event no trigger proposed, in an instance (`root` by default): `run.change`. */
  force(
    actor: Actor,
    run: string,
    request: { event: string; instance?: string; facts?: Record<string, unknown> },
  ): Promise<boolean>;
  /** Fires a pending timer now, as a forced event (`run.change`). */
  fireNow(
    actor: Actor,
    run: string,
    request: { timer: string; instance?: string },
  ): Promise<boolean>;
  /** Moves an instance's token to another path of its chart (`run.change`). */
  move(actor: Actor, run: string, request: { path: string[]; instance?: string }): Promise<void>;
  /** Edits an instance's variables and files (`run.change`). */
  edit(actor: Actor, run: string, request: DataEdit & { instance?: string }): Promise<void>;
  /** Replaces a live run's breakpoints (`run.control`). */
  setBreakpoints(actor: Actor, run: string, breakpoints: Breakpoint[]): Promise<BreakpointState[]>;
  /** The paths of an instance's files (`run.read`). */
  files(actor: Actor, run: string, instance: string): Promise<string[]>;
  /** An instance's file: now, or `at` a stamp of the history (`run.read`). */
  readFile(
    actor: Actor,
    run: string,
    instance: string,
    path: string,
    options?: { at?: string },
  ): Promise<string | undefined>;
  /** Cancels a live run (`run.cancel`); resolves the run once it ended. */
  cancel(actor: Actor, run: string, options?: { grace?: number }): Promise<RunInfo>;
  /** Terminates a live run (`run.terminate`); resolves the run once it ended. */
  terminate(actor: Actor, run: string): Promise<RunInfo>;
  /**
   * A live run's events as they happen (`run.read`), with its Run control's changes when the
   * actor may debug it (`run.debug`); the stream ends when the run ends or `signal` aborts.
   */
  watch(
    actor: Actor,
    run: string,
    options?: { signal?: AbortSignal },
  ): AsyncIterable<EngineApiEvent>;
  /**
   * Attaches a Debug session to a run (`run.debug`): the debugger's own cursor, focus, picked
   * state, watches and history window, never shown to another debugger.
   */
  attach(actor: Actor, run: string, changes?: SessionChanges): Promise<DebugSessionView>;
  /** The actor's session: the run at its cursor, its watches evaluated (`run.debug`). */
  session(actor: Actor, session: string): Promise<DebugSessionView>;
  /** Changes the actor's session (`run.debug`): moving the cursor only reads, nothing fires. */
  updateSession(actor: Actor, session: string, changes: SessionChanges): Promise<DebugSessionView>;
  /** The entries of the session's history window, narrowed to its focus (`run.debug`). */
  historyWindow(actor: Actor, session: string): Promise<HistoryPage>;
  /**
   * The visits and their durations the session's window overlaps, in its focus (`run.debug`).
   * With more instance tracks than `maxTracks`, the child tracks are summed up per group.
   */
  timeline(
    actor: Actor,
    session: string,
    options?: { maxTracks?: number },
  ): Promise<GroupedTimeline>;
  /**
   * Restart from here (`run.restore`): a new run, owned by the actor, continuing the run from a
   * point of its history on a branch of its run repository. The original is not changed. Of an
   * archived original whose repository is not in the run store: refused (`ArchivedRunError`),
   * reload it first (across run objects, its object serves its archived bundle: #458).
   */
  restartFrom(actor: Actor, run: string, request: RestartRequest): Promise<RunInfo>;
  /** Ends the actor's session. */
  detach(actor: Actor, session: string): Promise<void>;
  /**
   * The dry run of a migration (`run.migrate`, statewalker-root#663): what moving the run to
   * another process would do, computed on a copy; nothing is written. With `agent`, a dry run
   * that leaves problems asks the host's migration agent for a script (`proposal`).
   */
  dryRunMigration(actor: Actor, run: string, request: MigrationRequest): Promise<MigrationReport>;
  /**
   * Migrates a run at a quiet point (`run.migrate`): its dry run first, then, only when clean,
   * one `migrate` entry per instance and a run commit. A live run is released, migrated and
   * resumed. Throws a {@link MigrationError} with the report otherwise (an agent-written script
   * applied by an actor who is not a person, too). Undo: Restart from here before it.
   */
  migrate(actor: Actor, run: string, request: MigrationRequest): Promise<MigrationReport>;
  /**
   * Archives an ended run (`run.archive`, statewalker-fsm#451): its repository goes to the host's
   * archive store as one bundle (its LFS objects beside it), its run folder leaves the run store,
   * and its run index entry says `archived`. An alternative (a branch of its original's
   * repository) is archived as its branch alone, with the history it shares: a repository of its
   * own, which reloads alone (statewalker-fsm#458). Refused (`ArchiveRefusedError`) for a run that
   * has not ended, and a run with an alternative linked to its repository in the run store; on a
   * host without an archive store (`NoArchiveStoreError`).
   */
  archive(actor: Actor, run: string): Promise<RunInfo>;
  /**
   * Reloads an archived run (`run.archive`) from its bundle into the run store: it reads as before
   * the archive, and is no longer archived. The bundle stays in the archive store. Refused
   * (`ReloadRefusedError`) for a run that is not archived or whose folder is in the run store; on
   * a host without an archive store (`NoArchiveStoreError`).
   */
  reload(actor: Actor, run: string): Promise<RunInfo>;
  /** The same operations, each made by `actor`: what a connection serves for its peer. */
  as(actor: Actor): ActorApi;
};

/** The engine events {@link EngineApi.watch} streams. */
const WATCHED = [
  "instance.started",
  "step",
  "instance.ended",
  "instance.cancel",
  "run.terminated",
  "data.written",
  "data.edited",
  "run.committed",
  "proposal.dropped",
  "state.data",
  "state.data.removed",
  "log",
] as const;

/** One event of a watched run: an engine event (its name as `type`), or Run control's state. */
export type EngineApiEvent =
  | {
      [K in (typeof WATCHED)[number]]: { type: K } & EngineEvents[K];
    }[(typeof WATCHED)[number]]
  | { type: "control"; run: string; state: RunControlState };

/** The engine API with its actor bound: every operation without its first argument. */
export type ActorApi = {
  [K in Exclude<keyof EngineApi, "as">]: EngineApi[K] extends (
    actor: Actor,
    ...args: infer A
  ) => infer R
    ? (...args: A) => R
    : never;
};

/** The names of the engine API's operations. */
export const ENGINE_API_METHODS = [
  "publish",
  "processes",
  "definition",
  "start",
  "runs",
  "run",
  "open",
  "history",
  "query",
  "instances",
  "runTree",
  "instanceIndex",
  "control",
  "pause",
  "continue",
  "step",
  "stateData",
  "answer",
  "force",
  "fireNow",
  "move",
  "edit",
  "setBreakpoints",
  "files",
  "readFile",
  "cancel",
  "terminate",
  "watch",
  "attach",
  "session",
  "updateSession",
  "historyWindow",
  "timeline",
  "restartFrom",
  "detach",
  "dryRunMigration",
  "migrate",
  "archive",
  "reload",
] as const satisfies ReadonlyArray<keyof ActorApi>;

/** Fails to compile while an operation of the API is missing from {@link ENGINE_API_METHODS}. */
const everyMethodListed: Exclude<keyof ActorApi, (typeof ENGINE_API_METHODS)[number]> extends never
  ? true
  : false = true;
void everyMethodListed;

/**
 * The operations of `api` itself bound to `actor`, each called on `api`: unlike `api.as(actor)`,
 * which an object spread from an API (`{ ...api, timeline }`) keeps bound to the API it was spread
 * from, a wrapper's own operations are the ones called.
 */
export function bindActor(api: EngineApi, actor: Actor): ActorApi {
  const bound: Record<string, unknown> = {};
  for (const name of ENGINE_API_METHODS) {
    const method = api[name] as (this: EngineApi, actor: Actor, ...args: unknown[]) => unknown;
    bound[name] = (...args: unknown[]) => method.call(api, actor, ...args);
  }
  return bound as ActorApi;
}

/** Instances whose open visits a timeline reads at once. */
const OPEN_VISITS_AT_ONCE = 32;

/** A run the API does not know. */
export class UnknownRunError extends Error {
  readonly run: string;
  constructor(run: string) {
    super(`no run ${run}`);
    this.name = "UnknownRunError";
    this.run = run;
  }
}

/** An act that needs a run this engine advances, asked of one that is not (ended, or elsewhere). */
export class RunNotLiveError extends Error {
  readonly run: string;
  constructor(run: string) {
    super(`run ${run} is not advanced by this engine (it ended, or another host advances it)`);
    this.name = "RunNotLiveError";
    this.run = run;
  }
}

export function createEngineApi(options: EngineApiOptions): EngineApi {
  const { engine, history, library } = options;
  const { files } = engine.ports.runStore;

  /** Run control (one per live run, shared with every other path) and Debug sessions. */
  const runControls = runControlsOf(engine);
  const debug = runControls.store;
  const controlOf = (handle: RunHandle) => runControls.of(handle);
  const stateOf = (control: SharedRunControl) => runControls.stateOf(control);
  /** A host's start: it ends in `engine.start`, which checks `process.start` (and audits it). */
  const startHosted = (actor: Actor, request: StartRequest & { hash: string }) =>
    (options.start as NonNullable<EngineApiOptions["start"]>)(actor, request);

  const dataOf = (run: string): RunData => {
    const data = engine.data(run);
    if (!data) throw new RunNotLiveError(run);
    return data;
  };

  const readText = async (path: string): Promise<string | undefined> => {
    if (!(await files.exists(path))) return undefined;
    return utf8Text(files.read(path));
  };

  /**
   * For acts the engine checks and audits itself: refused here first (audited once, thrown),
   * otherwise left to the engine.
   */
  async function precheck(actor: Actor, act: Act, run: string) {
    const info = await infoOf(run);
    const target = { run, process: info.process };
    if (!(await engine.ports.policy.can(actor, act, target))) await demand(actor, act, target);
  }

  /** The events of one run, as they happen, with its Run control's changes; ends with the run. */
  async function* watchRun(
    actor: Actor,
    run: string,
    signal?: AbortSignal,
  ): AsyncGenerator<EngineApiEvent> {
    const handle = await onLive(actor, "run.read", run);
    const queue: EngineApiEvent[] = [];
    let wake: (() => void) | undefined;
    let done = false;
    const push = (event: EngineApiEvent) => {
      queue.push(event);
      wake?.();
    };
    const offs: Array<() => void> = [];
    for (const type of WATCHED) {
      offs.push(
        engine.bus.on(type, (payload) => {
          if (payload.run !== run) return;
          push({ type, ...structuredClone(payload) } as EngineApiEvent);
        }),
      );
    }
    let control: SharedRunControl | undefined;
    const { process } = await infoOf(run);
    if (await engine.ports.policy.can(actor, "run.debug", { run, process })) {
      control = await controlOf(handle);
      offs.push(control.onUpdate((state) => push({ type: "control", run, state })));
      push({ type: "control", run, state: control.toJSON() });
    }
    const finish = () => {
      done = true;
      wake?.();
    };
    handle.finished.then(finish, finish);
    signal?.addEventListener("abort", finish);
    try {
      for (;;) {
        while (queue.length) yield queue.shift() as EngineApiEvent;
        if (done) return;
        await new Promise<void>((resolve) => {
          wake = resolve;
        });
        wake = undefined;
      }
    } finally {
      for (const off of offs) off();
      signal?.removeEventListener("abort", finish);
    }
  }

  const checkInstance = (instance: string) => {
    if (!isInstancePath(instance)) {
      throw new RangeError(`${JSON.stringify(instance)} is not an instance path`);
    }
  };

  /** Checks `act` on a live run; resolves its handle. */
  async function onLive(actor: Actor, act: Act, run: string): Promise<RunHandle> {
    await onRun(actor, act, run);
    const handle = engine.handle(run);
    if (!handle) throw new RunNotLiveError(run);
    return handle;
  }

  /** The pinned closure of a root hash: it and every hash its bundles' `spawns` reach. */
  async function closureOf(root: string): Promise<Set<string>> {
    const seen = new Set<string>();
    const queue = [root];
    while (queue.length) {
      const hash = queue.pop() as string;
      if (seen.has(hash)) continue;
      seen.add(hash);
      queue.push(...Object.values((await engine.ports.loader.load(hash)).bundle.manifest.spawns));
    }
    return seen;
  }

  const needLibrary = () => {
    if (!library) throw new Error("this engine API has no process library");
    return library;
  };

  async function demand(actor: Actor, act: Act, target: AccessTarget) {
    if (!(await engine.allowed(actor, act, target))) {
      const on = target.run ? ` on run ${target.run}` : target.process ? ` ${target.process}` : "";
      throw new AccessDeniedError(`${actor.kind}:${actor.id} may not ${act}${on}`);
    }
  }

  const fromIndex = (entry: RunIndexEntry, handle?: RunHandle): RunInfo => ({
    run: entry.run,
    process: entry.process,
    hash: entry.hash,
    owner: entry.owner,
    status: handle ? "running" : entry.status,
    startedAt: entry.startedAt,
    ...(entry.endedAt !== undefined && !handle ? { endedAt: entry.endedAt } : {}),
    stamp: entry.stamp,
    live: !!handle,
    ...(entry.alternativeOf
      ? { alternativeOf: { run: entry.alternativeOf.run, stamp: entry.alternativeOf.stamp } }
      : {}),
    ...(entry.archived
      ? {
          archived: {
            at: entry.archived.at,
            path: entry.archived.path,
            bytes: entry.archived.bytes,
          },
        }
      : {}),
  });

  /** A run as known now: the run index, or the live handle before its first commit. */
  async function infoOf(run: string): Promise<RunInfo> {
    // Ids name folders: one that could leave its folder never reaches the store.
    if (!isRunId(run)) throw new RangeError(`${JSON.stringify(run)} is not a run id`);
    const handle = engine.handle(run);
    const entry = await readIndexEntry(files, run);
    if (entry) return fromIndex(entry, handle);
    if (handle) {
      const root = handle.snapshot().find((s) => s.instance === ROOT_INSTANCE);
      return {
        run,
        process: root?.process ?? "",
        hash: root?.hash ?? "",
        owner: handle.owner,
        status: "running",
        live: true,
      };
    }
    throw new UnknownRunError(run);
  }

  /** Checks `act` on a run; resolves the run. */
  async function onRun(actor: Actor, act: Act, run: string): Promise<RunInfo> {
    const info = await infoOf(run);
    await demand(actor, act, { run, process: info.process });
    return info;
  }

  async function instancesOf(run: string): Promise<string[]> {
    const folder = instancesFolder(run);
    if (!(await files.exists(folder))) return [];
    const out: string[] = [];
    for await (const entry of files.list(folder)) {
      if (entry.kind !== "directory") continue;
      const id = await instanceOfFolder(entry.name, (p) => files.read(runFilePath(run, p)));
      if (id) out.push(id);
    }
    return out;
  }

  /** The entries of `instances`, after `since`, ordered by stamp across them. */
  async function mergedEntries(run: string, instances: string[], since?: string) {
    const entries: HistoryEntry[] = [];
    for (const instance of instances) {
      for await (const entry of history.entries(run, instance, since)) entries.push(entry);
    }
    return entries.sort((a, b) => (a.stamp < b.stamp ? -1 : a.stamp > b.stamp ? 1 : 0));
  }

  /** Each instance's open visits before a stamp, and its process (statewalker-fsm#235). */
  const visitIndex = createVisitIndex(history);

  /** The instances of a session's run in its focus; undefined: every instance. */
  async function focusedInstances(session: { run: string; focus?: string }) {
    const { run, focus } = session;
    if (focus === undefined) return undefined;
    const all = await instancesOf(run);
    const name = focusedProcess(focus);
    if (name === undefined) return all.includes(focus) ? [focus] : [];
    const of: string[] = [];
    for (const instance of all) {
      if ((await visitIndex.processOf(run, instance)) === name) of.push(instance);
    }
    return of;
  }

  /**
   * The entries of a session's window, in its focus: a page after its stamp, or, following the
   * run, the last page read backwards. Never more of the history than the page.
   */
  async function sessionWindow(
    session: { run: string; focus?: string; window: SessionWindow },
    instances: string[] | undefined,
  ): Promise<HistoryPage> {
    const { run, window } = session;
    if (instances?.length === 0) return { entries: [] };
    const scope = instances ? { instances } : {};
    const limit = window.limit !== undefined ? { limit: window.limit } : {};
    if ("follow" in window && window.follow) return history.lastPage(run, { ...scope, ...limit });
    const since = "since" in window ? window.since : undefined;
    return history.page(run, { ...scope, ...limit, ...(since !== undefined ? { since } : {}) });
  }

  /**
   * A session's window, computed once for an ended run (the window and the timeline both need
   * it: #247); shared, never changed here.
   */
  function sessionPage(session: { run: string; focus?: string; window: SessionWindow }) {
    const key = JSON.stringify(["window", session.focus ?? null, session.window]);
    return ended.memo(session.run, key, async () =>
      sessionWindow(session, await focusedInstances(session)),
    );
  }

  /** The timeline of a session's window, in its focus, its tracks grouped past `maxTracks`. */
  async function sessionTimeline(
    actor: Actor,
    session: { run: string; focus?: string; window: SessionWindow },
    options: { maxTracks?: number },
  ): Promise<GroupedTimeline> {
    const instances = await focusedInstances(session);
    const page = await sessionPage(session);
    const open = page.entries.length
      ? await openVisits(
          session.run,
          instances ?? (await instancesOf(session.run)),
          page.entries[0].stamp,
        )
      : [];
    const timeline = windowTimeline(page, open);
    if (options.maxTracks === undefined) return { ...timeline, groups: [] };
    return groupTimeline(timeline, await instanceIndex(actor, session.run), {
      maxTracks: options.maxTracks,
    });
  }

  /** Each instance's visits open before `stamp`, read a few instances at a time. */
  async function openVisits(run: string, given: string[], stamp: string) {
    // An instance known to have ended before the stamp has no visit open then: not folded (#247).
    const ended = history.endedInstances(run);
    const instances = given.filter((instance) => {
      const end = ended.get(instance);
      return end === undefined || end >= stamp;
    });
    const open: TimelineVisit[] = [];
    for (let i = 0; i < instances.length; i += OPEN_VISITS_AT_ONCE) {
      const batch = instances.slice(i, i + OPEN_VISITS_AT_ONCE);
      const each = await Promise.all(batch.map((x) => visitIndex.openBefore(run, x, stamp)));
      for (const visits of each) open.push(...visits);
    }
    return open;
  }

  /**
   * The binding of an alternative with recorded agents: every agent state of the run's pinned
   * closure on the host's `recorded` adapter (by process name, which outranks a chart's own
   * adapter), and the default for any process the library cannot name.
   */
  async function recordedBinding(run: string): Promise<AgentBinding> {
    const processes: Record<string, string> = {};
    for (const hash of (await history.record(run))?.pinned ?? []) {
      const name = await library?.nameOf(hash);
      if (name) processes[name] = "recorded";
    }
    return { default: "recorded", ...(Object.keys(processes).length ? { processes } : {}) };
  }

  /** Runs being migrated: a second migration of one run at once is refused. */
  const migrating = new Set<string>();

  /** The paths of an instance's data files, as its run folder holds them now. */
  async function dataFiles(run: string, instance: string): Promise<string[]> {
    const folder = dataFolder(run, instance);
    if (!(await files.exists(folder))) return [];
    const out: string[] = [];
    for await (const entry of files.list(folder, { recursive: true })) {
      if (entry.kind === "file") out.push(entry.path.slice(folder.length + 1));
    }
    return out.sort();
  }

  /**
   * A migration's dry run: the run at rest (its last checkpoint and log), planned on a copy; a
   * live run must be quiet. Resolves the plan, its report and the stamp it was planned at.
   */
  async function planFor(actor: Actor, run: string, request: MigrationRequest, apply: boolean) {
    await onRun(actor, "run.migrate", run);
    const to = library ? await library.resolve(request.to) : request.to;
    const live = engine.handle(run);
    const busy: MigrationProblem[] = [];
    if (live) {
      if (live.control.held.length) {
        busy.push({ instance: ROOT_INSTANCE, code: "busy", message: "a proposal is held" });
      } else if (!engine.isBusy(run)) await history.settled(run);
      if (engine.isBusy(run)) {
        busy.push({
          instance: ROOT_INSTANCE,
          code: "busy",
          message: "the engine is at work on it",
        });
      }
    }
    const state = await history.restore(run);
    if (state.run.status !== "running") {
      throw new RangeError(`run ${run} has ended (${state.run.status}): it cannot migrate`);
    }
    const plan: MigrationPlan = await planMigration(
      {
        run,
        instances: state.instances.map(({ stamp: _, ...instance }) => instance),
        files: (instance) => dataFiles(run, instance),
        read: (instance, path) => state.read(instance, path),
        jobs: (instance) => jobStore(files, run, instance).list(),
      },
      {
        loader: engine.ports.loader,
        to,
        now: engine.ports.clock.now(),
        ...(request.script ? { script: request.script } : {}),
      },
    );
    plan.problems.unshift(...busy);
    if (apply && request.script && actor.kind !== "person") {
      plan.problems.push({
        instance: ROOT_INSTANCE,
        code: "approval",
        message: `an agent-written script applies only once a person approves it, not ${actor.kind}:${actor.id}`,
      });
    }
    const report: MigrationReport = {
      run,
      from: plan.from,
      to: plan.to,
      same: plan.same,
      clean: plan.problems.length === 0,
      problems: plan.problems,
      instances: plan.instances.map((m) => ({
        instance: m.instance,
        process: m.process,
        from: m.from,
        to: m.to,
        scripts: m.scripts,
        remap: m.remap,
        path: m.path,
        withdrawn: m.withdrawn,
      })),
    };
    if (!apply && request.agent && !report.clean && options.migrationAgent) {
      report.proposal = await options.migrationAgent({
        run,
        from: plan.from,
        to: plan.to,
        problems: structuredClone(plan.problems),
        instances: state.instances.map(({ stamp: _, ...instance }) => structuredClone(instance)),
      });
    }
    return { plan, report, base: state.stamp, live: !!live };
  }

  /** Alternatives being made, by id: a second restart with the same id is refused. */
  const restarting = new Set<string>();

  /** What is computed of ended runs, once (statewalker-fsm#236). */
  const ended = createEndedRuns(files, { live: (run) => engine.handle(run) !== undefined });
  const restored = restoredRuns(history, ended);
  /** Each run's history facts, kept between queries (statewalker-fsm#348). */
  const queryFacts = createQueryFacts(
    {
      history,
      async endedAt(run) {
        const entry = await readIndexEntry(files, run);
        if (!entry || entry.status === "running" || entry.archived) return undefined;
        return engine.handle(run) !== undefined ? undefined : entry.commit;
      },
    },
    options.queryFacts,
  );
  const sessions = new DebugSessions(
    sessionReader(engine, restored, {
      serves: async (run) => {
        const entry = await readIndexEntry(files, run);
        return entry !== undefined && entry.status !== "running" && !entry.archived;
      },
      index: (run) => indexOf(run),
      instances: (run, ids) =>
        ended.memo(run, JSON.stringify(["instances", ids]), async () => ({
          instances: (await history.restoreInstances(run, ids)).map(
            ({ stamp: _, ...i }) => i as InstanceSnapshot,
          ),
          // The run's last entry: its last checkpoint's.
          ...(await stampOf(run)),
        })),
    }),
    debug,
    options.sessionInstances,
  );
  const stampOf = async (run: string) => {
    const stamp = (await readIndexEntry(files, run))?.stamp;
    return stamp !== undefined ? { stamp } : {};
  };

  /** A run's instances, live or restored at its end: shared, never changed here. */
  async function instancesNow(actor: Actor, run: string): Promise<InstanceSnapshot[]> {
    await onRun(actor, "run.read", run);
    const handle = engine.handle(run);
    if (handle) return handle.snapshot();
    return (await restored(run)).instances;
  }
  /**
   * Every instance's process, definition, status, parent and active path (#279): a live run's
   * from the engine; another's from its ended-instances summary, restoring only the instances the
   * summary does not name (once for an ended run). Shared, never changed here.
   */
  async function instanceIndex(actor: Actor, run: string): Promise<InstanceInfo[]> {
    await onRun(actor, "run.read", run);
    const handle = engine.handle(run);
    if (handle) return handle.snapshot();
    return indexOf(run);
  }
  /** The instance index of a run no engine advances (no access check: the caller's). */
  function indexOf(run: string): Promise<InstanceInfo[]> {
    return ended.memo(run, JSON.stringify(["instance-index"]), async () => {
      const ids = await instancesOf(run);
      const summary = await history.endedSummary(run);
      const known: InstanceInfo[] = [];
      const missing: string[] = [];
      for (const instance of ids) {
        const e = summary.get(instance);
        if (e?.process !== undefined && e.hash !== undefined) {
          known.push({
            instance,
            process: e.process,
            hash: e.hash,
            status: e.status,
            ...(e.parent ? { parent: e.parent } : {}),
            machine: { path: [] },
          });
        } else missing.push(instance);
      }
      if (!missing.length) return known;
      // Not summed up (a run committed before the summaries, or still running): their snapshots.
      const rest = await history.restoreInstances(run, missing);
      return [
        ...known,
        ...rest.map(({ instance, process, hash, status, parent, machine }) => ({
          instance,
          process,
          hash,
          status,
          ...(parent ? { parent } : {}),
          machine: { path: [...machine.path] },
        })),
      ];
    });
  }

  /** The actor's session, once `run.debug` on its run is checked again. */
  async function sessionOf(actor: Actor, id: string) {
    const session = sessions.get(actor, id);
    await onRun(actor, "run.debug", session.run);
    return session;
  }

  const api: EngineApi = {
    async publish(actor, bundles) {
      await demand(actor, "process.publish", {});
      return { added: await needLibrary().publish(bundles) };
    },
    async definition(actor, process, options = {}) {
      let hash: string;
      if (options.run !== undefined) {
        const info = await onRun(actor, "run.read", options.run);
        if (!(await closureOf(info.hash)).has(process)) {
          throw new RangeError(`run ${options.run} did not pin ${JSON.stringify(process)}`);
        }
        hash = process;
      } else {
        hash = await needLibrary().resolve(process);
        const name = (await needLibrary().nameOf(hash)) ?? process;
        await demand(actor, "process.start", { process: name });
      }
      const { manifest, chart } = (await engine.ports.loader.load(hash)).bundle;
      return {
        name: manifest.name,
        hash: manifest.hash,
        version: manifest.version,
        description: manifest.description,
        ...(manifest.parameters ? { parameters: manifest.parameters } : {}),
        chart,
        spawns: manifest.spawns,
      };
    },
    async processes(actor) {
      const out = [];
      for (const entry of await needLibrary().list()) {
        if (await engine.ports.policy.can(actor, "process.start", { process: entry.name })) {
          out.push(entry);
        }
      }
      return out;
    },
    async start(actor, request) {
      const hash = await needLibrary().resolve(request.process);
      if (request.paused) {
        const name = (await needLibrary().nameOf(hash)) ?? request.process;
        await demand(actor, "run.control", { process: name });
      }
      const handle = options.start
        ? await startHosted(actor, { ...request, hash })
        : await engine.start({
            process: hash,
            actor,
            ...(request.parameters ? { parameters: request.parameters } : {}),
            ...(request.runId ? { runId: request.runId } : {}),
            ...(request.paused ? { paused: true } : {}),
          });
      if (request.paused && engine.handle(handle.id)) await stateOf(await controlOf(handle));
      return infoOf(handle.id);
    },
    async runs(actor, query = {}) {
      const out: RunInfo[] = [];
      for (const entry of await history.runs(query)) {
        const target = { run: entry.run, process: entry.process };
        if (await engine.ports.policy.can(actor, "run.read", target)) {
          out.push(fromIndex(entry, engine.handle(entry.run)));
        }
      }
      return out;
    },
    run: (actor, run) => onRun(actor, "run.read", run),
    async open(actor, run, { paused } = {}) {
      const info = await onRun(actor, "run.control", run);
      const live = engine.handle(run);
      if (live) {
        if (paused) {
          const control = await controlOf(live);
          control.pause(actor);
          await stateOf(control);
        }
        return infoOf(run);
      }
      if (info.status !== "running") {
        throw new RangeError(`run ${run} has ended (${info.status}): it cannot be opened`);
      }
      // Without `paused`, as a debugger left it (resumeWithRunControl).
      await resumeWithRunControl(engine, run, {
        ...(paused !== undefined ? { paused } : {}),
        resume: (hold) =>
          options.resume
            ? options.resume(actor, run, { paused: hold, prepare: async () => {} })
            : history.resume(run, { paused: hold }),
      });
      return infoOf(run);
    },
    async history(actor, run, query = {}) {
      await onRun(actor, "run.read", run);
      if (query.instance !== undefined) checkInstance(query.instance);
      return history.page(run, {
        ...(query.instance ? { instances: [query.instance] } : {}),
        ...(query.since !== undefined ? { since: query.since } : {}),
        ...(query.limit !== undefined ? { limit: query.limit } : {}),
      });
    },
    async query(actor, run, query, limits) {
      await onRun(actor, "run.read", run);
      if ("instance" in query && query.instance !== undefined) checkInstance(query.instance);
      const bound = narrowLimits({ ...HISTORY_QUERY_LIMITS, ...options.queryLimits }, limits);
      return queryFacts.query(run, query, bound);
    },
    async instances(actor, run) {
      return structuredClone(await instancesNow(actor, run));
    },
    async runTree(actor, run, options) {
      return runTree(await instanceIndex(actor, run), options);
    },
    async instanceIndex(actor, run, options = {}) {
      if (options.at === undefined) return structuredClone(await instanceIndex(actor, run));
      await onRun(actor, "run.read", run);
      const at = await restored(run, options.at);
      return at.instances.map(({ instance, process, hash, status, parent, machine }) => ({
        instance,
        process,
        hash,
        status,
        ...(parent ? { parent: structuredClone(parent) } : {}),
        machine: { path: [...machine.path] },
      }));
    },
    async control(actor, run) {
      return stateOf(await controlOf(await onLive(actor, "run.debug", run)));
    },
    async pause(actor, run) {
      const control = await controlOf(await onLive(actor, "run.control", run));
      control.pause(actor);
      return stateOf(control);
    },
    async continue(actor, run) {
      const control = await controlOf(await onLive(actor, "run.control", run));
      control.continue();
      return stateOf(control);
    },
    async step(actor, run, request = {}) {
      const control = await controlOf(await onLive(actor, "run.control", run));
      await control.step(request);
      return stateOf(control);
    },
    async stateData(actor, run) {
      await onLive(actor, "run.read", run);
      return dataOf(run).list();
    },
    async answer(actor, run, address, write, answerOptions = {}) {
      // The engine checks the act itself (and audits it); a refusal is thrown here first.
      await precheck(actor, answerOptions.as ? "run.change" : "run.answer", run);
      const data = dataOf(run);
      if (answerOptions.as) return data.answer(address, write, answerOptions.as, { by: actor });
      return data.answer(address, write, actor);
    },
    async files(actor, run, instance) {
      await onRun(actor, "run.read", run);
      checkInstance(instance);
      const folder = dataFolder(run, instance);
      if (!(await files.exists(folder))) return [];
      const out: string[] = [];
      for await (const entry of files.list(folder, { recursive: true })) {
        if (entry.kind === "file") out.push(entry.path.slice(folder.length + 1));
      }
      return out.sort();
    },
    async readFile(actor, run, instance, path, { at } = {}) {
      await onRun(actor, "run.read", run);
      checkInstance(instance);
      if (instancePathProblem(path)) throw notAnInstancePath(path);
      if (at !== undefined) {
        // The file, fetched with the records where the run is a copy that lacks it (#494).
        const also = [dataPath(instance, path)];
        return (await history.restore(run, at, { also })).read(instance, path);
      }
      return readText(runFilePath(run, dataPath(instance, path)));
    },
    async cancel(actor, run, { grace } = {}) {
      await precheck(actor, "run.cancel", run);
      const handle = engine.handle(run);
      if (!handle) throw new RunNotLiveError(run);
      await handle.cancel({ actor, ...(grace !== undefined ? { grace } : {}) });
      return infoOf(run);
    },
    async terminate(actor, run) {
      await precheck(actor, "run.terminate", run);
      const handle = engine.handle(run);
      if (!handle) throw new RunNotLiveError(run);
      await handle.terminate({ actor });
      return infoOf(run);
    },
    watch(actor, run, { signal } = {}) {
      return watchRun(actor, run, signal);
    },
    as(actor) {
      return bindActor(api, actor);
    },
    async force(actor, run, { event, instance, facts }) {
      const handle = await onLive(actor, "run.change", run);
      return handle.control.force(event, {
        actor,
        ...(facts ? { facts } : {}),
        ...(instance ? { instance } : {}),
      });
    },
    async fireNow(actor, run, { timer, instance = ROOT_INSTANCE }) {
      const handle = await onLive(actor, "run.change", run);
      return handle.control.fire(instance, timer, { actor });
    },
    async move(actor, run, { path, instance = ROOT_INSTANCE }) {
      const handle = await onLive(actor, "run.change", run);
      await handle.control.move(instance, path, { actor });
    },
    async edit(actor, run, { instance = ROOT_INSTANCE, ...changes }) {
      const handle = await onLive(actor, "run.change", run);
      await handle.control.edit(instance, changes, { actor });
    },
    async attach(actor, run, changes) {
      await onRun(actor, "run.debug", run);
      return sessions.view(await sessions.attach(actor, run, changes));
    },
    async session(actor, id) {
      return sessions.view(await sessionOf(actor, id));
    },
    async updateSession(actor, id, changes) {
      await sessionOf(actor, id);
      return sessions.view(await sessions.update(actor, id, changes));
    },
    async historyWindow(actor, id) {
      const session = await sessionOf(actor, id);
      return structuredClone(await sessionPage(session));
    },
    async timeline(actor, id, options = {}) {
      const session = await sessionOf(actor, id);
      const key = JSON.stringify([
        "timeline",
        session.focus ?? null,
        session.window,
        options.maxTracks ?? null,
      ]);
      return structuredClone(
        await ended.memo(session.run, key, () => sessionTimeline(actor, session, options)),
      );
    },
    async restartFrom(actor, run, { at, runId, agents = "recorded", jobs, paused }) {
      if (!isStamp(at)) throw new RangeError(`${JSON.stringify(at)} is not a stamp`);
      const policy = jobs === undefined ? undefined : jobBranchPolicy(jobs);
      const info = await onRun(actor, "run.restore", run);
      if (paused) await demand(actor, "run.control", { run, process: info.process });
      // An archived original: its repository, which the alternative would be a branch of, is not
      // in the run store (a copy of it is, beside an alternative restarted across objects).
      if (info.archived && !(await files.exists(runFolder(run)))) {
        throw new ArchivedRunError(run, info.archived.path);
      }
      const alt = runId ?? crypto.randomUUID();
      if (!isRunId(alt)) throw new RunIdError(alt, "is not a valid run id");
      // Claimed before anything is awaited: a second restart with the id is refused at once.
      if (restarting.has(alt)) throw new RunIdError(alt, "is taken by an existing run");
      restarting.add(alt);
      try {
        if (engine.handle(alt) || (await files.exists(runFolder(alt)))) {
          throw new RunIdError(alt, "is taken by an existing run");
        }
        // A point inside a step's work restarts from the step: resumed, the visit runs again.
        const steps = (await mergedEntries(run, await instancesOf(run))).filter(
          (e) => e.type === "step" && e.stamp <= at,
        );
        const step = steps[steps.length - 1];
        if (!step) throw new RangeError(`run ${run} has no step at or before ${at}`);
        const binding = agents === "recorded" ? await recordedBinding(run) : undefined;
        const prepare = () =>
          history.alternative({
            run,
            at: step.stamp,
            alt,
            owner: actor,
            ...(binding ? { agents: binding } : {}),
            ...(policy ? { jobs: policy } : {}),
          });
        const handle = options.resume
          ? await options.resume(actor, alt, { paused: paused === true, prepare })
          : await prepare().then(() => history.resume(alt, { paused: paused === true }));
        if (paused && engine.handle(alt)) await stateOf(await controlOf(handle));
      } finally {
        restarting.delete(alt);
      }
      return infoOf(alt);
    },
    async detach(actor, id) {
      sessions.detach(actor, id);
    },
    async dryRunMigration(actor, run, request) {
      return (await planFor(actor, run, request, false)).report;
    },
    async migrate(actor, run, request) {
      if (migrating.has(run)) throw new RangeError(`run ${run} is being migrated`);
      migrating.add(run);
      try {
        const { plan, report, base, live } = await planFor(actor, run, request, true);
        if (!report.clean) throw new MigrationError(report);
        if (report.same) return report;
        if (live && !engine.release(run)) {
          report.clean = false;
          report.problems.push({
            instance: ROOT_INSTANCE,
            code: "busy",
            message: "it left its rest",
          });
          throw new MigrationError(report);
        }
        // Resumed as a debugger left it (resumeWithRunControl): on the new process, or unchanged
        // when the migration failed to apply.
        const resume = () =>
          resumeWithRunControl(engine, run, {
            resume: (hold) =>
              options.resume
                ? options.resume(actor, run, { paused: hold, prepare: async () => {} })
                : history.resume(run, { paused: hold }),
          });
        try {
          await history.migrate(plan, {
            actor,
            ...(request.script ? { script: request.script } : {}),
            base,
          });
        } catch (error) {
          if (live) await resume();
          throw error;
        }
        if (live) await resume();
        return report;
      } finally {
        migrating.delete(run);
      }
    },
    async archive(actor, run) {
      await onRun(actor, "run.archive", run);
      queryFacts.drop(run);
      await history.archive(run);
      queryFacts.drop(run);
      await options.archiveChanged?.(run, true);
      return infoOf(run);
    },
    async reload(actor, run) {
      await onRun(actor, "run.archive", run);
      await history.reload(run);
      await options.archiveChanged?.(run, false);
      return infoOf(run);
    },
    async setBreakpoints(actor, run, breakpoints) {
      const control = await controlOf(await onLive(actor, "run.control", run));
      const set = control.setBreakpoints(breakpoints);
      await debug.flush(run);
      return set;
    },
  };
  return api;
}
