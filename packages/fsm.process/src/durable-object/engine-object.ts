// The engine object: one Durable Object hosting a whole engine, every run of a tenant (or a
// user) in its own SQLite storage (statewalker/statewalker-root#768). It is what the explorer and
// the debugger connect to on workerd: beside the run objects (one per run, `RunObject`), which
// scale a run apart from the others, the engine object keeps every run of its tenant in one
// engine, so sub-processes, Restart from here and the Start of a definition stay local to it.
//
// It serves, over hibernating WebSockets (`…/connect`), the channels of adapters/wire's
// channels.ts: the explorer, a debugger per target, each run's views with its file transfers, and
// the engine API. Its timers share the object's one alarm (`alarmClock`). At start it publishes
// the host's bundles (debug's `hostEngine`, as the browser's page Worker does) and lists the runs
// left running; it opens them once it is ready, each admitted by its pacer, so an object holding
// many runs opens them over its events, not in its first (statewalker-fsm#522). A request naming a
// run not yet opened opens it first (`resumingApi`).
//
// A host declares its own Durable Object class and forwards the runtime's calls (this entry
// imports nothing from Cloudflare):
//
//   export class FsmEngine {
//     constructor(ctx, env) { this.engine = new EngineObject(ctx, { actor, policy,
//       loader: env.LOADER, actorOf, bundles }); }
//     fetch(request) { return this.engine.fetch(request); }
//     alarm() { return this.engine.alarm(); }
//     webSocketMessage(ws, message) { return this.engine.webSocketMessage(ws, message); }
//     webSocketClose(ws) { return this.engine.webSocketClose(ws); }
//     webSocketError(ws) { return this.engine.webSocketClose(ws); }
//   }
import { webrunVcs } from "../adapters/vcs/index.ts";
import { type ChannelRoute, serveEngineApi, serveViewsChannel } from "../adapters/wire/index.ts";
import {
  type AccessPolicy,
  type Actor,
  type AgentStates,
  createEngine,
  type Engine,
  type EngineLimits,
  filesProcessLibrary,
  type JobExecutor,
  type Pacer,
  type ProcessBundle,
  type ProcessLoader,
  readBundleFiles,
  type Slice,
} from "../core/index.ts";
import {
  createDebuggerViews,
  type DebuggerViews,
  type DebuggerViewsOptions,
  type EngineApi,
  hostEngine,
  type LaterResume,
  resumeLater,
  resumingApi,
  warnNotResumed,
} from "../debug/index.ts";
import { createExplorer, type Explorer } from "../explorer/index.ts";
import { createHistory, type History } from "../history/index.ts";
import { createStateViews, type StateViews } from "../hitl/index.ts";
import { requestSurfaces } from "../views/index.ts";
import { type ArchiveOption, archiveOf } from "./archive-store.ts";
import { type AlarmClock, alarmClock } from "./clock.ts";
import { durableObjectRunLock } from "./lock.ts";
import {
  DURABLE_OBJECT_MEMORY_PROFILE,
  type DurableObjectMemoryProfile,
  historyMemoryOptions,
  queryFactsOptions,
  sqlStoreOptions,
} from "./memory-profile.ts";
import type { WebSocketPairLike } from "./run-object.ts";
import { eventPacer } from "./slice.ts";
import { type SqlRunStore, sqlRunStore } from "./sql-store.ts";
import type { DurableObjectStateLike, HibernatableWebSocketLike } from "./types.ts";
import { type Channel, type HibernatingConnections, hibernatingConnections } from "./websockets.ts";
import { type WorkerLoaderLike, workerLoaderProcessLoader } from "./worker-loader.ts";

export type EngineObjectOptions = {
  /** What the object may hold in memory (default `DURABLE_OBJECT_MEMORY_PROFILE`). */
  memory?: DurableObjectMemoryProfile;
  /** The host's actor: the publisher of the bundles and the resumer of the runs. */
  actor: Actor;
  /** The access policy; there is no default. */
  policy: AccessPolicy;
  /** The Worker Loader binding the processes load through. */
  loader: WorkerLoaderLike;
  /**
   * Who a request comes from, as the host authenticated it; undefined refuses it (401). The actor
   * of a WebSocket is kept for its whole life (across hibernation).
   */
  actorOf(request: Request): Actor | undefined | Promise<Actor | undefined>;
  /** Published at every start of the object, before the runs are resumed. */
  bundles?(): Promise<ProcessBundle[]>;
  /** The debugger's options (`maxTracks`, `groupPage`). */
  debugger?: DebuggerViewsOptions;
  /**
   * The agent states of the engine (`createAgents`), made from the object's process loader (the
   * scripted adapter takes it to find a bundle's `scripted/` stand-ins). Without them, an agent
   * state fails its `agent` check.
   */
  agents?: (loader: ProcessLoader) => AgentStates;
  limits?: EngineLimits;
  /** The host's job executors, by kind (see RunObject's: a long job runs in a runner object). */
  jobs?: Record<string, JobExecutor>;
  /**
   * The host's archive store (statewalker/statewalker-fsm#451), as RunObject's: an R2 bucket
   * (`r2ArchiveStore`), or a folder of the object's own SQLite store (`objectArchive()`). Without
   * it, no run is archived or reloaded.
   */
  archive?: ArchiveOption;
  /** The loaded workers' compatibility date. */
  compatibilityDate?: string;
  /** Makes a WebSocket pair; the runtime's `WebSocketPair` by default. */
  webSocketPair?(): WebSocketPairLike;
  /**
   * How long the engine must be quiet (no engine event) before an event the object handled is
   * done, in ms (default 50): the object stays in its event while the runs' writes settle.
   */
  quietFor?: number;
  /**
   * How much of a run one event carries (`EVENT_SLICE` by default, slice.ts): once it is spent the
   * run goes on in the object's next event, from its alarm (statewalker-fsm#226).
   */
  slice?: Slice;
};

const text = (body: string, status: number) => new Response(body, { status });
const tick = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * The engine object. Its `fetch` serves `GET …/connect` with `Upgrade: websocket`: a hibernating
 * WebSocket carrying the channels `explorer`, `debugger:run:<run>`, `debugger:process:<name>`,
 * `a2ui:<run>` and `api`, as the request's actor. Anything else is 404.
 */
export class EngineObject {
  readonly ctx: DurableObjectStateLike;
  readonly options: EngineObjectOptions;
  readonly store: SqlRunStore;
  readonly clock: AlarmClock;
  /** The engine's slices: one per event of the object (slice.ts). */
  readonly pacer: Pacer;
  readonly history: History;
  readonly views: StateViews;
  readonly engine: Engine;
  readonly connections: HibernatingConnections;
  /** Set once the object is ready to serve. */
  api?: EngineApi;
  private explorer?: Explorer;
  /** The views, whose connect to a run waiting for its turn opens it first. */
  private readonly openingViews: StateViews;
  private debuggers?: DebuggerViews;
  private lastEvent = 0;
  private later?: LaterResume;
  private opening = false;
  private readonly ready: Promise<void>;

  constructor(ctx: DurableObjectStateLike, options: EngineObjectOptions) {
    this.ctx = ctx;
    this.options = options;
    const memory = options.memory ?? DURABLE_OBJECT_MEMORY_PROFILE;
    this.store = sqlRunStore(ctx.storage, sqlStoreOptions(memory));
    const files = this.store.files;
    this.clock = alarmClock(ctx.storage);
    this.pacer = eventPacer(this.clock, options.slice);
    this.history = createHistory(this.store, {
      vcs: webrunVcs({ reflog: false, ...(memory.vcs ? { memory: memory.vcs } : {}) }),
      ...historyMemoryOptions(memory),
      // A repack's CPU counts in the event's slice (statewalker-fsm#414).
      repack: { pace: (cost) => this.pacer.admit(cost) },
      ...(options.archive ? { archive: archiveOf(options.archive, this.store) } : {}),
    });
    this.views = createStateViews({ surfaces: requestSurfaces });
    this.openingViews = {
      ...this.views,
      connect: async (run, actor, port) => {
        await this.later?.ensure(run);
        return this.views.connect(run, actor, port);
      },
    };
    const loader = workerLoaderProcessLoader({
      loader: options.loader,
      source: (hash) => readBundleFiles(files, hash),
      ...(options.compatibilityDate ? { compatibilityDate: options.compatibilityDate } : {}),
    });
    this.engine = createEngine({
      runStore: this.store,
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
    this.connections = hibernatingConnections((channel, route, actor) =>
      this.serveChannel(channel, route, actor as Actor),
    );
    // Before any event: publish, list the runs left running, and take over the WebSockets that
    // outlived an earlier instance of the object. The runs are opened after, from the first event
    // (`openLater`; their due timers fire then): paced, an open waiting for the next event inside
    // this block would never go on.
    this.ready = ctx.blockConcurrencyWhile(async () => {
      const host = await hostEngine({
        engine: this.engine,
        history: this.history,
        library: { ...filesProcessLibrary(files), loader },
        // Keyed by this object, not its state: a new object over the same state takes over.
        lock: durableObjectRunLock(this),
        actor: options.actor,
        ...(options.bundles ? { bundles: options.bundles() } : {}),
        queryFacts: queryFactsOptions(memory),
        resume: false,
      });
      const later = await resumeLater(host.api, options.actor, (cost) => this.pacer.admit(cost));
      this.later = later;
      const api = resumingApi(host.api, later);
      this.api = api;
      this.explorer = createExplorer({ api, engine: this.engine });
      this.debuggers = createDebuggerViews(api, options.debugger);
      this.connections.resume(ctx.getWebSockets());
    });
    // Its failure is each event's: they await `ready`.
    this.ready.catch(() => {});
  }

  /**
   * Begins opening the runs left running, once. Each event calls it after it began its slice: an
   * open admitted before that would come on top of the first event's slice (statewalker-fsm#533).
   */
  private openLater(): void {
    if (this.opening) return;
    this.opening = true;
    this.later?.start().then(warnNotResumed);
  }

  /** Resolves once the engine has been quiet for `quietFor` ms (at most 10 s). */
  async quiet(): Promise<void> {
    const quietFor = this.options.quietFor ?? 50;
    const end = Date.now() + 10_000;
    while (Date.now() < end && Date.now() - this.lastEvent < quietFor) await tick(quietFor / 2);
  }

  async fetch(request: Request): Promise<Response> {
    await this.ready;
    this.pacer.begin();
    this.openLater();
    const path = new URL(request.url).pathname;
    if (!path.endsWith("/connect")) return text("not found", 404);
    if (request.headers.get("upgrade")?.toLowerCase() !== "websocket") {
      return text("expected a WebSocket upgrade", 426);
    }
    const actor = await this.options.actorOf(request);
    if (!actor) return text("unauthorized", 401);
    const pair = this.options.webSocketPair?.() ?? newWebSocketPair();
    this.ctx.acceptWebSocket(pair[1]);
    this.connections.accept(pair[1], actor);
    return new Response(null, { status: 101, webSocket: pair[0] } as ResponseInit);
  }

  private serveChannel(channel: Channel, route: ChannelRoute, actor: Actor): boolean {
    const { api, explorer, debuggers } = this;
    if (!api || !explorer || !debuggers) return false;
    switch (route.type) {
      case "a2ui":
        serveViewsChannel(this.openingViews, route.run, actor, channel, {
          files: {
            openFile: this.history.openFile,
            openArchive: this.history.openArchive,
            uploadFile: this.engine.uploadFile,
          },
        });
        return true;
      case "api":
        serveEngineApi(channel, api, actor);
        return true;
      case "explorer": {
        const stop = explorer.connect(actor, channel);
        channel.closeSignal?.addEventListener("abort", stop);
        return true;
      }
      case "debugger":
        debuggers.connect(route.target, actor, channel).then(
          (stop) => {
            if (channel.closeSignal?.aborted) stop();
            else channel.closeSignal?.addEventListener("abort", stop);
          },
          () => channel.close?.(),
        );
        return true;
    }
  }

  /** The object's `alarm()`: a timer came due. */
  async alarm(): Promise<void> {
    await this.ready;
    this.pacer.begin();
    this.openLater();
    this.lastEvent = Date.now();
    this.clock.fire();
    await this.quiet();
  }

  /** The object's `webSocketMessage()`. */
  async webSocketMessage(ws: HibernatableWebSocketLike, message: string | ArrayBuffer) {
    await this.ready;
    this.pacer.begin();
    this.openLater();
    this.lastEvent = Date.now();
    this.connections.message(ws, message);
    await this.quiet();
  }

  /** The object's `webSocketClose()` and `webSocketError()`. */
  async webSocketClose(ws: HibernatableWebSocketLike) {
    await this.ready;
    this.openLater();
    this.connections.closed(ws);
  }
}

function newWebSocketPair(): WebSocketPairLike {
  const Pair = (globalThis as { WebSocketPair?: new () => WebSocketPairLike }).WebSocketPair;
  if (!Pair) throw new Error("no WebSocketPair in this runtime: pass options.webSocketPair");
  return new Pair();
}
