// The run object: a Durable Object per run. The runtime runs at most one instance of an object
// id, so only the engine in the run's object advances the run (the run lock between hosts). The
// object keeps the run repository in its own SQLite storage, the run index in the host's run
// directory, its timers on its storage alarm, and serves the run's A2UI surfaces and the engine
// API over hibernating WebSockets.
//
// A host declares its own Durable Object class and forwards the runtime's calls to a RunObject
// (this entry imports nothing from Cloudflare):
//
//   export class FsmRun {
//     constructor(ctx, env) { this.run = new RunObject(ctx, { policy, loader: env.LOADER,
//       directory: env.DIRECTORY.get(env.DIRECTORY.idFromName("directory")), actorOf }); }
//     fetch(request) { return this.run.fetch(request); }
//     alarm() { return this.run.alarm(); }
//     webSocketMessage(ws, message) { return this.run.webSocketMessage(ws, message); }
//     webSocketClose(ws) { return this.run.webSocketClose(ws); }
//     webSocketError(ws) { return this.run.webSocketClose(ws); }
//   }
import { webrunVcs } from "../adapters/vcs/index.ts";
import { type ChannelRoute, serveViewsChannel } from "../adapters/wire/index.ts";
import {
  type AccessPolicy,
  type Actor,
  type AgentStates,
  createEngine,
  type Engine,
  type EngineLimits,
  isRunId,
  type JobExecutor,
  mountedRunStore,
  type Pacer,
  type ProcessLoader,
  RUN_INDEX,
  RUNS_ROOT,
  type RunHandle,
  RunIdError,
  type RunLease,
  runFolder,
  type Slice,
  utf8Text,
} from "../core/index.ts";
import {
  bundleRun,
  createDebuggerViews,
  createEngineApi,
  type DebuggerViews,
  type DebuggerViewsOptions,
  type EngineApi,
  federatedEngineApi,
  restartFromBundle,
  restartPoint,
  resumeWithRunControl,
  runLfsObjects,
} from "../debug/index.ts";
import { EXPLORER_EVENTS } from "../explorer/index.ts";
import {
  type ArchiveStore,
  createHistory,
  type History,
  type RunRecord,
  type RunVcs,
  readIndexEntry,
  readRunRecord,
} from "../history/index.ts";
import { createStateViews, type StateViews } from "../hitl/index.ts";
import { requestSurfaces } from "../views/index.ts";
import { type ArchiveOption, archiveOf } from "./archive-store.ts";
import { type AlarmClock, alarmClock } from "./clock.ts";
import { COPY_SLICE, type CopySlicePolicy } from "./copy-slice.ts";
import {
  type DependentsGuard,
  dependentsClient,
  dependentsGuard,
  dependentsRoute,
  readsClient,
  readsOriginal,
  readsRoute,
  serveDependents,
  serveReads,
  withDependent,
} from "./dependents.ts";
import { dependentsRecord } from "./dependents-record.ts";
import {
  directoryLibrary,
  type FetcherLike,
  type RunDirectoryClient,
  runDirectoryClient,
} from "./directory.ts";
import { decodeDelivery, type JobDelivery } from "./job-runner.ts";
import { durableObjectRunLock } from "./lock.ts";
import {
  DURABLE_OBJECT_MEMORY_PROFILE,
  type DurableObjectMemoryProfile,
  historyMemoryOptions,
  queryFactsOptions,
  sqlStoreOptions,
} from "./memory-profile.ts";
import { objectFetch, runOfGitUrl, shallowRestartCopy } from "./restart-shallow.ts";
import {
  copyOptionsOf,
  failure,
  fetchRunCopy,
  RUN_BUNDLE,
  RUN_CALLS,
  RUN_RESTART,
  restartAcrossObjects,
  runObjectApi,
  serveRunBundle,
  serveRunCall,
  serveRunRestart,
} from "./run-calls.ts";
import {
  fetchLfsList,
  RUN_GIT,
  RUN_LFS,
  RUN_POINT,
  runGitPath,
  serveRunGit,
  serveRunPoint,
  serveRunValue,
} from "./run-git-route.ts";
import { eventPacer } from "./slice.ts";
import { type SqlRunStore, sqlRunStore } from "./sql-store.ts";
import type { DurableObjectStateLike, HibernatableWebSocketLike } from "./types.ts";
import { type Channel, type HibernatingConnections, hibernatingConnections } from "./websockets.ts";
import { type WorkerLoaderLike, workerLoaderProcessLoader } from "./worker-loader.ts";

/** A WebSocket pair as the runtime makes one: the client's end and the object's. */
export type WebSocketPairLike = { 0: unknown; 1: HibernatableWebSocketLike };

export type RunObjectOptions = {
  /** The access policy; there is no default. */
  policy: AccessPolicy;
  /** The Worker Loader binding the run's processes load through. */
  loader: WorkerLoaderLike;
  /** The host's run directory object (its stub): published bundles and the run index. */
  directory: FetcherLike;
  /**
   * Who a request comes from, as the host authenticated it; undefined refuses the request (401).
   * The actor of a WebSocket is kept for its whole life (across hibernation).
   */
  actorOf(request: Request): Actor | undefined | Promise<Actor | undefined>;
  /**
   * Serves the engine API on a connection's `api` channel, as `actor`; without it the channel is
   * refused.
   */
  api?(channel: Channel, actor: Actor, run: RunObject): void;
  limits?: EngineLimits;
  /**
   * The agent states of the engine (`createAgents`), made from the object's process loader (as
   * `EngineObjectOptions.agents`). Without them, an agent state fails its `agent` check.
   */
  agents?: (loader: ProcessLoader) => AgentStates;
  /** The debugger's options (`maxTracks`, `groupPage`) of the run's debugger (`debugger:run:<run>`). */
  debugger?: DebuggerViewsOptions;
  /**
   * The other run objects (statewalker-root#770): the run's debugger works over the engine API
   * spanning them, so its Restart from here makes the alternative in an object of its own. Without
   * it, the debugger has the object's own API (a restart is refused: it would put two runs here).
   */
  federation?: {
    /** The object of a run (its stub). */
    runObject(run: string): FetcherLike;
    /** The headers that make a run object's `actorOf` see `actor`. */
    actorHeaders(actor: Actor): Record<string, string>;
  };
  /**
   * How Restart from here into this object copies the original (statewalker-fsm#491): shallowly
   * over the original's git route (the default), or as its whole bundle; an archived original
   * is copied from its bundle either way.
   */
  restartCopy?: (alt: string) => "shallow" | "bundle";
  /**
   * How much of a shallow copy one alarm completes (statewalker-fsm#492); `COPY_SLICE` by
   * default.
   */
  copySlice?: CopySlicePolicy;
  /**
   * The host's job executors, by kind (statewalker-root#696). A long job must not run inline in
   * the object: give it a `runnerExecutor`, whose runner posts the outcome to `…/<run>/deliver`.
   */
  jobs?: Record<string, JobExecutor>;
  /** A run commit happens at the next step once this many ms passed since the last. */
  logTimeout?: number;
  /**
   * The host's archive store (statewalker/statewalker-fsm#451): where the history's `archive`
   * puts the run's bundle once it ended, and `reload` reads it back. An R2 bucket
   * (`r2ArchiveStore`), or a folder of the object's own SQLite store (`objectArchive()`). Without
   * it, the run is neither archived nor reloaded.
   */
  archive?: ArchiveOption;
  /** The loaded workers' compatibility date. */
  compatibilityDate?: string;
  /** What the object may hold in memory (default `DURABLE_OBJECT_MEMORY_PROFILE`). */
  memory?: DurableObjectMemoryProfile;
  /** Makes a WebSocket pair; the runtime's `WebSocketPair` by default. */
  webSocketPair?(): WebSocketPairLike;
  /**
   * How long the run must be quiet (no engine event) before an event the object handled is done,
   * in ms (default 50): the object stays in its event while the run's writes settle.
   */
  quietFor?: number;
  /**
   * How much of a run one event carries (`EVENT_SLICE` by default, slice.ts): once it is spent the
   * run goes on in the object's next event, from its alarm (statewalker-fsm#226).
   */
  slice?: Slice;
  /**
   * How long the object gathers its run's changes before it tells the run directory of them, in
   * ms (default 100): the directory refreshes the explorer it serves (statewalker-root#770). The
   * changes of an event are told before the event ends.
   */
  notifyMs?: number;
};

/**
 * Where the object keeps its own run's id (plain text, outside the run store's layout): written
 * when it claims a run (a start, or an alternative restarted into it), so that a copy of an
 * original kept beside its alternative is never taken for the object's run.
 */
const OWN_RUN = "/object/run";

const json = (value: unknown, status = 200) =>
  new Response(JSON.stringify(value), { status, headers: { "content-type": "application/json" } });
const text = (body: string, status: number) => new Response(body, { status });
const tick = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * The run object. Its `fetch` serves, for the run named by the path's segment before the last
 * (`…/<run>/<action>`):
 *
 * - `POST …/<run>/start` `{process, parameters?, paused?}`: starts a published process (by name
 *   or hash) as the run, paused when asked (`run.control` too); 409 when the object already holds
 *   a run;
 * - `GET …/<run>/status`: the run's id, process and status at its last commit; 404 before start;
 * - `POST …/<run>/deliver` {@link JobDelivery}: a job's outcome from its runner (job-runner.ts);
 * - `GET …/<run>/connect` with `Upgrade: websocket`: a hibernating WebSocket carrying channels
 *   (`a2ui:<run>`, `api`);
 * - `POST …/<run>/api`: a call of its engine API ({@link api}), as run-calls.ts says: what the run
 *   directory's engine API spanning objects forwards (statewalker/statewalker-root#770).
 */
export class RunObject {
  readonly ctx: DurableObjectStateLike;
  readonly options: RunObjectOptions;
  readonly store: SqlRunStore;
  readonly directory: RunDirectoryClient;
  readonly clock: AlarmClock;
  /** The engine's slices: one per event of the object (slice.ts). */
  readonly pacer: Pacer;
  readonly history: History;
  /** The run repository's vcs (Restart from here bundles and unbundles with it). */
  readonly vcs: RunVcs;
  /** The host's archive store, if it has one: the history's, and the copies' of an archived run. */
  readonly archive?: ArchiveStore;
  readonly views: StateViews;
  /**
   * Its run's alternatives in other objects that still read its history (statewalker-fsm#493):
   * the run's archive waits for them.
   */
  readonly dependents: DependentsGuard;
  readonly engine: Engine;
  readonly connections: HibernatingConnections;
  /**
   * The engine API of the object's one run: what the run directory's API spanning objects
   * forwards to it. Its `start` starts the object's run (refused once it holds one); it publishes
   * nothing (the directory holds the library).
   */
  readonly api: EngineApi;
  /** The run's debugger (`debugger:run:<run>`), over the object's engine API. */
  readonly debuggers: DebuggerViews;
  /** The run this object holds, once started or found in its storage. */
  runId?: string;
  handle?: RunHandle;
  private lease?: RunLease;
  private lastEvent = 0;
  /** The run changed since the directory was last told. */
  private changed = false;
  private notifyTimer?: ReturnType<typeof setTimeout>;
  /** The directory being told, once at a time. */
  private notifying: Promise<void> = Promise.resolve();
  /** The run the requests name (`…/<run>/…`): the object's name, the one run it may hold. */
  private addressed?: string;
  /** A restart into this object is under way. */
  private restarting = false;
  /** A start is under way. */
  private starting = false;
  private readonly ready: Promise<void>;

  constructor(ctx: DurableObjectStateLike, options: RunObjectOptions) {
    this.ctx = ctx;
    this.options = options;
    const memory = options.memory ?? DURABLE_OBJECT_MEMORY_PROFILE;
    this.store = sqlRunStore(ctx.storage, sqlStoreOptions(memory));
    const { federation } = options;
    this.vcs = webrunVcs({
      reflog: false,
      ...(memory.vcs ? { memory: memory.vcs } : {}),
      // A copy of an original fetched shallowly reads what it lacks from the original's object,
      // as the alternative's owner (statewalker-fsm#491).
      ...(federation
        ? {
            remoteFetch: (url: string) =>
              objectFetch(federation.runObject(runOfGitUrl(url) ?? ""), () =>
                this.copyActor ? federation.actorHeaders(this.copyActor) : {},
              ),
          }
        : {}),
    });
    this.directory = runDirectoryClient(options.directory);
    this.archive = options.archive ? archiveOf(options.archive, this.store) : undefined;
    const runStore = mountedRunStore(this.store, { [RUN_INDEX]: this.directory.indexFiles });
    this.clock = alarmClock(ctx.storage);
    this.pacer = eventPacer(this.clock, options.slice);
    this.dependents = dependentsGuard(dependentsRecord(this.store.files), {
      holds: (run) => this.store.files.exists(runFolder(run)),
      reads: (run, alternative) => this.alternativeReads(run, alternative),
    });
    this.history = createHistory(runStore, {
      vcs: this.vcs,
      ...historyMemoryOptions(memory),
      // A repack's CPU counts in the event's slice (statewalker-fsm#414).
      repack: { pace: (cost) => this.pacer.admit(cost) },
      ...(options.logTimeout !== undefined ? { logTimeout: options.logTimeout } : {}),
      ...(this.archive ? { archive: this.archive } : {}),
      dependents: this.dependents,
    });
    this.views = createStateViews({ surfaces: requestSurfaces });
    const loader = workerLoaderProcessLoader({
      loader: options.loader,
      source: (hash) => this.directory.bundle(hash),
      ...(options.compatibilityDate ? { compatibilityDate: options.compatibilityDate } : {}),
    });
    this.engine = createEngine({
      runStore,
      clock: this.clock,
      loader,
      policy: options.policy,
      extensions: [this.history.extension, this.views.extension],
      pacer: this.pacer,
      ...(options.limits ? { limits: options.limits } : {}),
      ...(options.jobs ? { jobs: options.jobs } : {}),
      ...(options.agents ? { agents: options.agents(loader) } : {}),
    });
    for (const event of [
      "instance.started",
      "step",
      "instance.ended",
      "data.written",
      "run.committed",
      "state.data",
      "state.data.removed",
      "log",
    ] as const) {
      this.engine.bus.on(event, () => {
        this.lastEvent = Date.now();
      });
    }
    for (const event of EXPLORER_EVENTS) this.engine.bus.on(event, () => this.change());
    this.api = createEngineApi({
      engine: this.engine,
      history: this.history,
      library: directoryLibrary(this.directory),
      start: (actor, request) => this.startRun(actor, request),
      // Only the object's own run (or its first, an alternative restarted into it): an open or a
      // restart of any other would put a second run in this object.
      resume: (_actor, run, { paused, prepare }) => this.resumeRun(run, paused === true, prepare),
      archiveChanged: (run, archived) => this.archiveChanged(run, archived),
      queryFacts: queryFactsOptions(memory),
    });
    this.debuggers = createDebuggerViews(this.spanning(), options.debugger);
    this.connections = hibernatingConnections((channel, route, actor) =>
      this.serveChannel(channel, route, actor as Actor),
    );
    // Before any event: find the run, resume it if it was running (its due timers fire), and
    // take over the WebSockets that outlived an earlier instance of the object.
    this.ready = ctx.blockConcurrencyWhile(async () => {
      await this.load();
      this.connections.resume(ctx.getWebSockets());
    });
  }

  private async load() {
    const runs: string[] = [];
    for await (const entry of this.store.files.list(RUNS_ROOT)) {
      if (entry.kind === "directory") runs.push(entry.name);
    }
    if (!runs.length) return;
    const marked = await this.ownRun();
    if (marked !== undefined) {
      // The run the object claimed; none when that claim never made its run (a refused restart
      // whose copy was not removed is not the object's run).
      if (!runs.includes(marked)) return;
      this.runId = marked;
      const claimed = await this.record();
      this.copyActor = claimed?.owner;
      if (claimed?.status === "running") await this.resume(marked);
      return;
    }
    // An object from before the claim was kept: beside an alternative restarted into it, a copy
    // of its original (the base of the alternative's history); its run is the one no other run
    // here is the original of.
    const originals = new Set<string>();
    for (const run of runs) {
      const of = (await readRunRecord(this.store.files, run))?.alternativeOf?.run;
      if (of) originals.add(of);
    }
    const own = runs.filter((run) => !originals.has(run));
    if (own.length !== 1) throw new Error(`a run object holds one run, found ${runs.join(", ")}`);
    this.runId = own[0];
    const record = await this.record();
    this.copyActor = record?.owner;
    if (record?.status === "running") await this.resume(this.runId);
  }

  /**
   * `POST …/<alt>/restart`: the alternative `alt` restarted into this object, from the copy of its
   * original this object fetches from the original's object (its federation), as `actor`.
   */
  private restartInto(request: Request, actor: Actor, alt: string): Promise<Response> {
    const { federation } = this.options;
    return serveRunRestart(
      request,
      (original, restart) => {
        if (!federation) {
          throw new Error("a run object restarts an alternative only with its federation");
        }
        this.copyActor = actor;
        // The original's record of its incomplete alternatives (statewalker-fsm#493).
        const dependents = dependentsClient(federation.runObject, federation.actorHeaders);
        const shallow =
          this.options.restartCopy?.(alt) === "bundle"
            ? undefined
            : shallowRestartCopy({
                engine: this.engine,
                vcs: this.vcs,
                objectOf: federation.runObject,
                actorHeaders: federation.actorHeaders,
              });
        return withDependent(dependents, actor, original, alt, async (state) => {
          // Whether the copy is shallow: only then does the alternative read its original later.
          let shallowly = false;
          const info = await restartFromBundle(
            { engine: this.engine, vcs: this.vcs, api: this.api },
            actor,
            original,
            (by, run) => fetchRunCopy(federation.runObject(run), federation.actorHeaders, by, run),
            restart,
            state === "archived" || !shallow
              ? undefined
              : async (by, run, at) => (shallowly = await shallow(by, run, at)),
          );
          // A bundle copy is whole: the original no longer waits for this alternative.
          if (state === "begun" && !shallowly) await dependents.complete(actor, original, alt);
          return info;
        });
      },
      alt,
    );
  }

  /**
   * The object's run was archived or reloaded (the engine API's `archive`, `reload`): the
   * directory is told. A reload of the run the object claimed makes it the object's run again,
   * also when the object was created again while the run was archived (load() found no run).
   */
  private async archiveChanged(run: string, archived: boolean): Promise<void> {
    if (archived && (this.runId ?? (await this.ownRun())) === run) {
      // Its own run archived (as a repository of its own, an alternative too): a copy of an
      // original kept beside it, the base of its history, is needed no more (statewalker-fsm#458).
      const copies: string[] = [];
      for await (const entry of this.store.files.list(RUNS_ROOT)) {
        if (entry.kind === "directory" && entry.name !== run) copies.push(entry.path);
      }
      for (const path of copies) await this.store.files.remove(path);
    }
    if (!archived && !this.runId && (await this.ownRun()) === run) this.runId = run;
    if (this.runId === run) this.change();
  }

  /** The run the object claimed (OWN_RUN), if it kept one. */
  private async ownRun(): Promise<string | undefined> {
    if (!(await this.store.files.exists(OWN_RUN))) return undefined;
    return (await utf8Text(this.store.files.read(OWN_RUN))).trim();
  }

  /** Keeps `run` as the object's claimed run: the only run load() takes for its own. */
  private async claimOwn(run: string): Promise<void> {
    await this.store.files.write(OWN_RUN, [new TextEncoder().encode(run)]);
  }

  /**
   * Resumes the run it found running: the object's one resume point. The run opens as a debugger
   * left it, paused or with its breakpoints armed (`resumeWithRunControl`,
   * statewalker/statewalker-fsm#146).
   */
  private resume(run: string): Promise<RunHandle> {
    return resumeWithRunControl(this.engine, run, {
      resume: (hold) => this.advance(() => this.history.resume(run, { paused: hold })),
    });
  }

  /**
   * Who a copy's lazy fetches from its original act as (statewalker-fsm#491): the restart's actor,
   * then the alternative's owner.
   */
  private copyActor?: Actor;

  /** The run's `run.json` at its last commit. */
  private async record(): Promise<RunRecord | undefined> {
    return this.runId ? readRunRecord(this.store.files, this.runId) : undefined;
  }

  /** Advances the run under its lease: `begin` starts or resumes it. */
  private async advance(begin: () => Promise<RunHandle>): Promise<RunHandle> {
    const id = this.runId as string;
    // Keyed by this object, not its state: a host that loads a new object over the same state
    // (CellB's hibernation keeps `ctx`) takes the run over (statewalker-fsm#114).
    const lease = await durableObjectRunLock(this).acquire(id);
    if (!lease) throw new Error(`run ${id} is already advanced in this object`);
    try {
      const handle = await begin();
      this.handle = handle;
      this.lease = lease;
      const release = () => {
        void lease.release();
      };
      handle.finished.then(release, release);
      return handle;
    } catch (error) {
      await lease.release();
      throw error;
    }
  }

  /**
   * Resolves once the run did nothing for `quietFor` ms (at most 10 s): its writes settled. The
   * directory is told of its changes before.
   */
  async quiet(): Promise<void> {
    const quietFor = this.options.quietFor ?? 50;
    const end = Date.now() + 10_000;
    while (Date.now() < end && Date.now() - this.lastEvent < quietFor) await tick(quietFor / 2);
    await this.notify();
  }

  /** The run changed: the directory is told `notifyMs` later, or at the end of the event. */
  private change() {
    this.changed = true;
    this.notifyTimer ??= setTimeout(() => void this.notify(), this.options.notifyMs ?? 100);
  }

  /** Tells the directory the run changed, if it did since it was last told. */
  private notify(): Promise<void> {
    clearTimeout(this.notifyTimer);
    this.notifyTimer = undefined;
    if (!this.changed || !this.runId) return this.notifying;
    this.changed = false;
    const run = this.runId;
    this.notifying = this.notifying.then(() =>
      this.directory.changed(run).catch((error) => {
        console.warn(`run ${run}: the run directory was not told of a change`, error);
      }),
    );
    return this.notifying;
  }

  /**
   * The engine API the run's debugger works over: across the run objects when the host gives
   * them (the cross-run calls answered by this object's API, over the directory's library and run
   * index), else this object's own.
   */
  private spanning(): EngineApi {
    const { federation } = this.options;
    const own = this.api;
    if (!federation) {
      return federatedEngineApi({ directory: own, runOf: () => own });
    }
    return federatedEngineApi({
      directory: own,
      runOf: (run) =>
        run === this.runId
          ? own
          : runObjectApi(federation.runObject(run), run, federation.actorHeaders),
      restart: restartAcrossObjects(federation.runObject, federation.actorHeaders),
    });
  }

  /**
   * Opens a run through the engine API (`open`, or Restart from here making the alternative): the
   * object's own run, or its first (an alternative restarted into a new object).
   */
  private async resumeRun(run: string, paused: boolean, prepare: () => Promise<void>) {
    if (this.runId && this.runId !== run) {
      throw new RunIdError(run, `is not run ${this.runId}, this object's run`);
    }
    if (!this.runId && this.starting) throw new RunIdError(run, "waits for a start under way");
    const claimed = !this.runId;
    this.runId = run;
    try {
      return await this.advance(async () => {
        await prepare();
        return this.history.resume(run, { paused });
      });
    } catch (error) {
      if (claimed) this.runId = undefined;
      throw error;
    }
  }

  /**
   * Starts the object's run (the engine API's start): refused once the object holds a run or is
   * starting one, and for a start that names no run.
   */
  private async startRun(
    actor: Actor,
    request: {
      hash: string;
      runId?: string;
      parameters?: Record<string, unknown>;
      paused?: boolean;
    },
  ): Promise<RunHandle> {
    const run = request.runId;
    if (!run) throw new RunIdError("", "is needed: a run object starts the run named by its path");
    // Claimed before the first await: a second start at the same time is refused.
    if (this.addressed !== undefined && run !== this.addressed) {
      throw new RunIdError(run, `is not run ${this.addressed}, the run this object is for`);
    }
    if (this.runId || this.starting || this.restarting) {
      throw new RunIdError(run, "is taken by an existing run");
    }
    this.starting = true;
    this.runId = run;
    try {
      await this.claimOwn(run);
      return await this.advance(() =>
        this.engine.start({
          process: request.hash,
          actor,
          runId: run,
          ...(request.parameters ? { parameters: request.parameters } : {}),
          ...(request.paused ? { paused: true } : {}),
        }),
      );
    } catch (error) {
      // The claim stays: it names a run that is not here, which load() takes for no run.
      this.runId = undefined;
      throw error;
    } finally {
      this.starting = false;
    }
  }

  async fetch(request: Request): Promise<Response> {
    await this.ready;
    this.pacer.begin();
    const path = new URL(request.url).pathname;
    const dependents = dependentsRoute(path);
    if (dependents) return this.serveDependents(request, dependents.run);
    if (readsRoute(path)) return this.serveReads(request);
    const parts = path.split("/").filter(Boolean).map(decodeURIComponent);
    // `…/<run>/<action>`, or the git route's `…/<run>/git/<its path>` (run-git-route.ts).
    const git = runGitPath(parts);
    const [run, action] = git ? [git.run, RUN_GIT] : parts.slice(-2);
    if (!run || !action) return text("not found", 404);
    if (!isRunId(run)) return text(`"${run}" is not a run id`, 400);
    if (this.runId && run !== this.runId) {
      return text(`this object holds run ${this.runId}, not ${run}`, 404);
    }
    // The run the host addresses this object by: the only one it may start, whatever channel the
    // start comes over (the host's own `api` hook too).
    this.addressed = run;
    const actor = await this.options.actorOf(request);
    if (!actor) return text("unauthenticated", 401);
    switch (action) {
      case "start":
        if (request.method !== "POST") return text("POST to start", 405);
        return this.start(run, actor, request);
      case "deliver": {
        // A job's outcome, posted back by its runner (job-runner.ts): the object, evicted while
        // the job ran elsewhere, resumed the run when it was created again.
        if (request.method !== "POST") return text("POST a job delivery", 405);
        if (!(await this.options.policy.can(actor, "run.change", { run }))) {
          return text("forbidden", 403);
        }
        let delivery: JobDelivery;
        try {
          delivery = decodeDelivery(await request.text());
        } catch (error) {
          return text((error as Error).message, 400);
        }
        const recorded = await this.engine.deliverJob(run, delivery);
        await this.quiet();
        return json({ recorded });
      }
      case RUN_BUNDLE:
        // The run's repository for Restart from here in another object (`run.restore`).
        if (request.method !== "POST") return text("POST to bundle", 405);
        return serveRunBundle(async () =>
          bundleRun(
            {
              engine: this.engine,
              vcs: this.vcs,
              ...(this.archive ? { archive: this.archive } : {}),
            },
            actor,
            run,
            // A shallow copy's asks no bundle, only some LFS objects (statewalker-fsm#491).
            copyOptionsOf(request),
          ),
        );
      case RUN_LFS:
        // The run's LFS objects, for a copy of it completing in another object (#492).
        return serveRunValue(request, () =>
          runLfsObjects({ engine: this.engine, vcs: this.vcs }, actor, run),
        );
      case RUN_POINT:
        // Where a restart branches from, for a shallow copy in another object (#491).
        return serveRunPoint(request, (at) =>
          restartPoint(
            { engine: this.engine, vcs: this.vcs, history: this.history },
            actor,
            run,
            at,
          ),
        );
      case RUN_GIT:
        // The run's repository over git protocol v2, upload-pack only, for Restart from here in
        // another object (`run.restore`; statewalker-fsm#490).
        return serveRunGit(request, { engine: this.engine, vcs: this.vcs, actor, run });
      case RUN_RESTART: {
        // Restart from here into this object: the original's copy, fetched from its object, then
        // the alternative `run`.
        if (request.method !== "POST") return text("POST to restart", 405);
        // Only into an object holding no run (claimed before the first await: one at a time).
        if (this.runId || this.starting || this.restarting) {
          return failure(new RunIdError(run, "is taken by an existing run"));
        }
        this.restarting = true;
        let response: Response;
        try {
          // The claim stays if the restart fails (it names a run that is not here: no run). What
          // an earlier restart cut short left (a copy) goes first.
          await this.claimOwn(run);
          const left: string[] = [];
          for await (const entry of this.store.files.list(RUNS_ROOT)) {
            if (entry.kind === "directory") left.push(entry.path);
          }
          for (const path of left) await this.store.files.remove(path);
          response = await this.restartInto(request, actor, run);
          // A shallow copy completes in the background, from the next alarm (#492).
          if (response.ok) this.clock.wakeSoon();
        } finally {
          this.restarting = false;
        }
        await this.quiet();
        return response;
      }
      case RUN_CALLS: {
        const response = await serveRunCall(request, this.api, actor, run);
        await this.quiet();
        return response;
      }
      case "status": {
        if (!(await this.options.policy.can(actor, "run.read", { run }))) {
          return text("forbidden", 403);
        }
        const record = await this.record();
        if (!record) return text(`no run ${run}`, 404);
        return json({ run, process: record.process, hash: record.hash, status: record.status });
      }
      case "connect": {
        if (request.headers.get("upgrade")?.toLowerCase() !== "websocket") {
          return text("expected a WebSocket upgrade", 426);
        }
        if (!(await this.options.policy.can(actor, "run.read", { run }))) {
          return text("forbidden", 403);
        }
        const pair = this.options.webSocketPair?.() ?? newWebSocketPair();
        this.ctx.acceptWebSocket(pair[1]);
        this.connections.accept(pair[1], actor);
        return new Response(null, { status: 101, webSocket: pair[0] } as ResponseInit);
      }
      default:
        return text("not found", 404);
    }
  }

  /**
   * `PUT`/`DELETE …/<run>/dependents/<alt>` (dependents.ts, statewalker-fsm#493): an alternative
   * in another object begins or completes reading this run's history, as its actor with
   * `run.restore` on the run (as for its bundle). Served for the object's run, archived too.
   */
  private async serveDependents(request: Request, run: string): Promise<Response> {
    if (!isRunId(run)) return text(`"${run}" is not a run id`, 400);
    const own = this.runId ?? (await this.ownRun());
    if (own !== undefined && own !== run)
      return text(`this object holds run ${own}, not ${run}`, 404);
    // An object that kept no claim (from before it) knows its archived run by the run index.
    const entry = await readIndexEntry(this.engine.ports.runStore.files, run);
    if (!entry) return text(`no run ${run}`, 404);
    const actor = await this.options.actorOf(request);
    if (!actor) return text("unauthenticated", 401);
    return serveDependents(request, this.dependents, (original) =>
      this.engine.allowed(actor, "run.restore", { run: original, process: entry.process }),
    );
  }

  /**
   * `GET …/<alt>/reads/<original>` (dependents.ts, statewalker-fsm#499): the original's object
   * asks whether this object's alternative still reads its history, as the original's owner with
   * `run.read` on the original.
   */
  private async serveReads(request: Request): Promise<Response> {
    const actor = await this.options.actorOf(request);
    if (!actor) return text("unauthenticated", 401);
    return serveReads(
      request,
      (alternative, original) =>
        readsOriginal(this.store.files, { alternative, original, restarting: this.restarting }),
      async (original) => this.options.policy.can(actor, "run.read", { run: original }),
    );
  }

  /**
   * Whether `alternative`, named by this object's dependents record, still reads `run`'s history:
   * asked of its object as the run's owner. Throws when it cannot be asked (the entry is kept).
   */
  private async alternativeReads(run: string, alternative: string): Promise<boolean> {
    const { federation } = this.options;
    if (!federation) throw new Error("a run object asks its alternatives only with its federation");
    const owner = (await readRunRecord(this.store.files, run))?.owner;
    if (!owner) throw new Error(`run ${run} has no owner to ask its alternatives as`);
    return readsClient(federation.runObject, federation.actorHeaders).reads(
      owner,
      alternative,
      run,
    );
  }

  /**
   * `POST …/<run>/start` `{process, parameters?, paused?}`: starts the object's run through its
   * engine API (`paused` needs `run.control` too: the run's proposals wait for a debugger).
   */
  private async start(run: string, actor: Actor, request: Request): Promise<Response> {
    if (this.runId || this.starting) {
      return text(`run ${this.runId ?? run} is already started`, 409);
    }
    const body = (await request.json().catch(() => undefined)) as
      | { process?: unknown; parameters?: Record<string, unknown>; paused?: unknown }
      | undefined;
    if (typeof body?.process !== "string") return text("start needs {process}", 400);
    if (body.paused !== undefined && typeof body.paused !== "boolean") {
      return text("paused is true or false", 400);
    }
    const hash = await this.directory.resolve(body.process);
    if (!hash) return text(`no published process "${body.process}"`, 404);
    try {
      await this.api.start(actor, {
        process: hash,
        runId: run,
        ...(body.parameters ? { parameters: body.parameters } : {}),
        ...(body.paused ? { paused: true } : {}),
      });
    } catch (error) {
      const message = (error as Error)?.message ?? String(error);
      const name = (error as Error)?.name;
      const status = name === "AccessDeniedError" ? 403 : name === "RunIdError" ? 409 : 400;
      return text(message, status);
    }
    await this.quiet();
    return json({ run, hash });
  }

  private serveChannel(channel: Channel, route: ChannelRoute, actor: Actor): boolean {
    if (route.type === "api") {
      if (!this.options.api) return false;
      this.options.api(channel, actor, this);
      return true;
    }
    // A run object serves its own run: its views while it is live (with their file transfers,
    // read-only ones once it is not), and its debugger, read-only once the run ended
    // (statewalker-root#770). The explorer and a
    // definition's debugger are the run directory's (refused here).
    if (route.type === "debugger") {
      const { target } = route;
      if (!("run" in target) || !this.runId || target.run !== this.runId) return false;
      this.debuggers.connect(target, actor, channel).then(
        (stop) => {
          if (channel.closeSignal?.aborted) stop();
          else channel.closeSignal?.addEventListener("abort", stop);
        },
        () => channel.close?.(),
      );
      return true;
    }
    if (route.type !== "a2ui") return false;
    // Once the run is not live (it ended, or the object let it go) its views refuse, and the
    // channel serves its files for reading only (statewalker/statewalker-fsm#389).
    if (!this.runId || route.run !== this.runId) return false;
    serveViewsChannel(this.views, route.run, actor, channel, {
      files: {
        openFile: this.history.openFile,
        openArchive: this.history.openArchive,
        uploadFile: this.engine.uploadFile,
      },
    });
    return true;
  }

  /** The object's `alarm()`: a timer came due. */
  async alarm(): Promise<void> {
    await this.ready;
    this.pacer.begin();
    this.lastEvent = Date.now();
    this.clock.fire();
    await this.completeCopy();
    await this.quiet();
  }

  /** What the original said of its blobs' sizes, kept between slices (lost with the object). */
  private readonly copySizes = new Map<string, number>();
  private completing = false;

  /**
   * One slice of the completion of the object's copy of its original, while it is incomplete
   * (statewalker-fsm#492): the next alarm comes at once while there is more, after `retryMs` when
   * the slice failed (the original unreachable: the copy keeps its promisor remote). Complete, the
   * original is told it no longer waits for this alternative.
   */
  private async completeCopy(): Promise<void> {
    const { federation } = this.options;
    if (!federation || !this.runId || this.completing || !this.vcs.completeSlice) return;
    const record = await this.record();
    const original = record?.alternativeOf?.run;
    if (!original) return;
    const files = this.store.files;
    const folder = runFolder(original);
    if (!(await files.exists(folder)) || !(await this.vcs.incomplete?.(files, folder))) return;
    const slice = this.options.copySlice ?? COPY_SLICE;
    const actor = this.copyActor ?? record.owner;
    const object = federation.runObject(original);
    this.completing = true;
    try {
      const result = await this.vcs.completeSlice(
        files,
        folder,
        slice,
        {
          list: () => fetchLfsList(object, federation.actorHeaders(actor), original),
          fetch: async (oids) =>
            (
              await fetchRunCopy(object, federation.actorHeaders, actor, original, {
                bundle: false,
                lfs: oids,
                working: false,
              })
            ).lfs ?? [],
        },
        this.copySizes,
      );
      if (!result.complete) {
        this.clock.wakeSoon();
        return;
      }
      // The original no longer waits for this alternative (statewalker-fsm#493): told first, the
      // copy finished after, so a notice that failed is given again at the next alarm.
      await dependentsClient(federation.runObject, federation.actorHeaders).complete(
        actor,
        original,
        this.runId,
      );
      await this.vcs.finishCopy?.(files, folder);
      this.copySizes.clear();
    } catch (error) {
      console.error(`completing the copy of ${original}:`, error);
      this.clock.wakeAt(Date.now() + slice.retryMs);
    } finally {
      this.completing = false;
    }
  }

  /** The object's `webSocketMessage()`. */
  async webSocketMessage(ws: HibernatableWebSocketLike, message: string | ArrayBuffer) {
    await this.ready;
    this.pacer.begin();
    this.lastEvent = Date.now();
    this.connections.message(ws, message);
    await this.quiet();
  }

  /** The object's `webSocketClose()` and `webSocketError()`. */
  async webSocketClose(ws: HibernatableWebSocketLike) {
    await this.ready;
    this.connections.closed(ws);
  }
}

function newWebSocketPair(): WebSocketPairLike {
  const Pair = (globalThis as { WebSocketPair?: new () => WebSocketPairLike }).WebSocketPair;
  if (!Pair) throw new Error("no WebSocketPair in this runtime: pass options.webSocketPair");
  return new Pair();
}
