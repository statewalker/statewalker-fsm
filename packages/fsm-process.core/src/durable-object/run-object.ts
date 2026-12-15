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
  createEngine,
  type Engine,
  type EngineLimits,
  isRunId,
  type JobExecutor,
  type Pacer,
  RUN_INDEX,
  RUNS_ROOT,
  type RunHandle,
  type RunLease,
  runFolder,
  type Slice,
} from "../core/index.ts";
import { resumeWithRunControl } from "../debug/index.ts";
import { createHistory, type History, type RunRecord, readRunRecord } from "../history/index.ts";
import { createStateViews, type StateViews } from "../hitl/index.ts";
import { requestSurfaces } from "../views/index.ts";
import { type AlarmClock, alarmClock } from "./clock.ts";
import { type FetcherLike, type RunDirectoryClient, runDirectoryClient } from "./directory.ts";
import { decodeDelivery, type JobDelivery } from "./job-runner.ts";
import { durableObjectRunLock } from "./lock.ts";
import { mountedRunStore } from "./mounted.ts";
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
   * The host's job executors, by kind (statewalker-root#696). A long job must not run inline in
   * the object: give it a `runnerExecutor`, whose runner posts the outcome to `…/<run>/deliver`.
   */
  jobs?: Record<string, JobExecutor>;
  /** A run commit happens at the next step once this many ms passed since the last. */
  logTimeout?: number;
  /** The loaded workers' compatibility date. */
  compatibilityDate?: string;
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
};

const json = (value: unknown, status = 200) =>
  new Response(JSON.stringify(value), { status, headers: { "content-type": "application/json" } });
const text = (body: string, status: number) => new Response(body, { status });
const tick = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * The run object. Its `fetch` serves, for the run named by the path's segment before the last
 * (`…/<run>/<action>`):
 *
 * - `POST …/<run>/start` `{process, parameters?}`: starts a published process (by name or hash)
 *   as the run; 409 when the object already holds a run;
 * - `GET …/<run>/status`: the run's id, process and status at its last commit; 404 before start;
 * - `POST …/<run>/deliver` {@link JobDelivery}: a job's outcome from its runner (job-runner.ts);
 * - `GET …/<run>/connect` with `Upgrade: websocket`: a hibernating WebSocket carrying channels
 *   (`a2ui:<run>`, `api`).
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
  readonly views: StateViews;
  readonly engine: Engine;
  readonly connections: HibernatingConnections;
  /** The run this object holds, once started or found in its storage. */
  runId?: string;
  handle?: RunHandle;
  private lease?: RunLease;
  private lastEvent = 0;
  /** A start is under way. */
  private starting = false;
  private readonly ready: Promise<void>;

  constructor(ctx: DurableObjectStateLike, options: RunObjectOptions) {
    this.ctx = ctx;
    this.options = options;
    this.store = sqlRunStore(ctx.storage);
    this.directory = runDirectoryClient(options.directory);
    const runStore = mountedRunStore(this.store, { [RUN_INDEX]: this.directory.indexFiles });
    this.clock = alarmClock(ctx.storage);
    this.pacer = eventPacer(this.clock, options.slice);
    this.history = createHistory(runStore, {
      vcs: webrunVcs({ reflog: false }),
      ...(options.logTimeout !== undefined ? { logTimeout: options.logTimeout } : {}),
    });
    this.views = createStateViews({ surfaces: requestSurfaces });
    this.engine = createEngine({
      runStore,
      clock: this.clock,
      loader: workerLoaderProcessLoader({
        loader: options.loader,
        source: (hash) => this.directory.bundle(hash),
        ...(options.compatibilityDate ? { compatibilityDate: options.compatibilityDate } : {}),
      }),
      policy: options.policy,
      extensions: [this.history.extension, this.views.extension],
      pacer: this.pacer,
      ...(options.limits ? { limits: options.limits } : {}),
      ...(options.jobs ? { jobs: options.jobs } : {}),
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
    if (runs.length > 1) throw new Error(`a run object holds one run, found ${runs.join(", ")}`);
    this.runId = runs[0];
    const record = await this.record();
    if (record?.status === "running") await this.resume(runs[0]);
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

  /** Resolves once the run did nothing for `quietFor` ms (at most 10 s): its writes settled. */
  async quiet(): Promise<void> {
    const quietFor = this.options.quietFor ?? 50;
    const end = Date.now() + 10_000;
    while (Date.now() < end && Date.now() - this.lastEvent < quietFor) await tick(quietFor / 2);
  }

  async fetch(request: Request): Promise<Response> {
    await this.ready;
    this.pacer.begin();
    const parts = new URL(request.url).pathname.split("/").filter(Boolean).map(decodeURIComponent);
    const [run, action] = parts.slice(-2);
    if (!run || !action) return text("not found", 404);
    if (!isRunId(run)) return text(`"${run}" is not a run id`, 400);
    if (this.runId && run !== this.runId) {
      return text(`this object holds run ${this.runId}, not ${run}`, 404);
    }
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

  private async start(run: string, actor: Actor, request: Request): Promise<Response> {
    // Claimed before the first await: a second start at the same time is refused, never lets go
    // of the run this one starts.
    if (this.runId || this.starting)
      return text(`run ${this.runId ?? run} is already started`, 409);
    this.starting = true;
    try {
      return await this.startClaimed(run, actor, request);
    } finally {
      this.starting = false;
    }
  }

  private async startClaimed(run: string, actor: Actor, request: Request): Promise<Response> {
    if (await this.store.files.exists(runFolder(run))) {
      return text(`run ${run} is already in this object`, 409);
    }
    const body = (await request.json().catch(() => undefined)) as
      | { process?: unknown; parameters?: Record<string, unknown> }
      | undefined;
    if (typeof body?.process !== "string") return text("start needs {process}", 400);
    const hash = await this.directory.resolve(body.process);
    if (!hash) return text(`no published process "${body.process}"`, 404);
    this.runId = run;
    try {
      await this.advance(() =>
        this.engine.start({
          process: hash,
          actor,
          runId: run,
          ...(body.parameters ? { parameters: body.parameters } : {}),
        }),
      );
    } catch (error) {
      this.runId = undefined;
      const message = (error as Error)?.message ?? String(error);
      const status = (error as Error)?.name === "AccessDeniedError" ? 403 : 400;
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
    // A run object serves its own run's views and the API; the explorer and debuggers are a
    // host's (refused here).
    if (route.type !== "a2ui") return false;
    if (!this.runId || route.run !== this.runId || !this.handle) return false;
    serveViewsChannel(this.views, route.run, actor, channel);
    return true;
  }

  /** The object's `alarm()`: a timer came due. */
  async alarm(): Promise<void> {
    await this.ready;
    this.pacer.begin();
    this.lastEvent = Date.now();
    this.clock.fire();
    await this.quiet();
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
