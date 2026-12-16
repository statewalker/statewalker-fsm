// The Node host: one folder (its home) holds the run store, the published bundles and the run
// leases. The host advances a run only while it holds the run's lease; any host reads any run.
//
//   <home>/runs/…, <home>/index/runs/…    run repositories and the run index (see core/layout.ts)
//   <home>/bundles/<hash>/…               published bundles, by definition hash
//   <home>/index/processes/<name>.json    {"name", "hashes": [oldest … newest]}
//   <home>/locks/<run>.lease              run leases (lease.ts)
import { userInfo } from "node:os";
import { ClientStub, type WriteOutcome } from "@statewalker/webrun-views";
import { webrunVcs } from "../adapters/vcs/index.ts";
import { type AgentAdapter, recordedAdapter } from "../agents/index.ts";
import {
  type AccessPolicy,
  type Actor,
  type AgentStates,
  type AnswerWrite,
  type Clock,
  createEngine,
  type Engine,
  type EngineLimits,
  filesProcessLibrary,
  type InputRequest,
  isRunId,
  type ProcessLoader,
  type RunHandle,
  RunIdError,
  type RunLease,
  type RunLock,
  RunLockedError,
  systemClock,
} from "../core/index.ts";
import {
  createEngineApi,
  type EngineApi,
  recordedCalls,
  resumeRunning,
  resumeWithRunControl,
} from "../debug/index.ts";
import type { ProcessBundle } from "../definitions/index.ts";
import { createHistory, type History } from "../history/index.ts";
import {
  createStateViews,
  REQUEST_PATHS,
  requestAddressOf,
  type StateViews,
  surfaceIdOf,
} from "../hitl/index.ts";
import { requestSurfaces } from "../views/index.ts";
import { abandonLease, type LeaseOptions, leaseRunLock } from "./lease.ts";
import { nodeRunStore } from "./run-store.ts";

// One definition, in core: the Node entry keeps exporting it.
export { RunLockedError };

export type NodeHostOptions = {
  /** The host's folder. */
  home: string;
  /** Who acts through this host: the starter of its runs and the answerer of its CLI. */
  actor?: Actor;
  /** The access policy; there is no default (`singleUserPolicy(actor)` for standalone use). */
  policy: AccessPolicy;
  clock?: Clock;
  /** The run lock: lease files under the home by default. */
  lock?: RunLock;
  lease?: LeaseOptions;
  limits?: EngineLimits;
  /** A run commit happens at the next step once this many ms passed since the last. */
  logTimeout?: number;
  /**
   * The scan at start: resume every unfinished run whose lease is free (a long-lived host), each
   * as a debugger left it, through the engine API's `open` as the host's actor (`resumeRunning`).
   */
  resumeRuns?: boolean;
  /**
   * The agent states of the engine (`createAgents`), made from the host's process loader, which
   * the scripted adapter takes to find a bundle's `scripted/` stand-ins. Without them, an agent
   * state fails its `agent` check. `host.recorded` replays the calls of the run an alternative
   * branched from: register it as `recorded`, the adapter Restart from here binds an
   * alternative's agent states to (statewalker/statewalker-fsm#356).
   */
  agents?: (loader: ProcessLoader, host: HostAgents) => AgentStates;
};

/** What the host gives its agents factory. */
export type HostAgents = {
  /** Replays the original run's agent calls in an alternative (the history's recordings). */
  recorded: AgentAdapter;
};

/** An open request of a run, where it is. */
export type OpenRequest = {
  instance: string;
  state: string;
  key: string;
  /** Its A2UI surface id. */
  surface: string;
  request: InputRequest;
};

/** A run this host advances. */
export type HostedRun = {
  readonly id: string;
  readonly handle: RunHandle;
  readonly lease: RunLease;
  /** The run's A2UI client of the host's actor: what the CLI renders and answers through. */
  readonly client: ClientStub;
  /**
   * Resolves `ended` once the run ended, or `waiting` once nothing happened in it for `idle` ms
   * and a request is open (or for `10 × idle` ms without one, while the run rests: a timer, a
   * child); never while a job, such as an agent call, is at work in any of its instances.
   */
  settle(options?: { idle?: number }): Promise<"ended" | "waiting">;
  /** The run's open requests, the root's first. */
  openRequests(): OpenRequest[];
  /**
   * Answers an open request through the A2UI profile, as the host's actor. `request` is its key,
   * `<instance>/<state>/<key>` or its surface id.
   */
  answer(request: string, write: AnswerWrite): Promise<WriteOutcome>;
};

export type NodeHost = {
  readonly home: string;
  readonly actor: Actor;
  readonly engine: Engine;
  readonly history: History;
  readonly views: StateViews;
  /**
   * The engine API over this host: runs it starts are hosted (it takes their lease). Serve it on
   * a connection's `api` channel with `serveEngineApi(port, host.api, actor)`.
   */
  readonly api: EngineApi;
  /** Publishes bundles: each by hash, and its name's index. Nothing is ever removed. */
  publish(bundles: ProcessBundle[]): Promise<void>;
  /** A process's definition hash: a published name's newest, or a published hash itself. */
  resolve(process: string): Promise<string>;
  /** Starts a published process (by name or hash), by the host's actor unless `actor` is given. */
  start(
    process: string,
    options?: {
      parameters?: Record<string, unknown>;
      runId?: string;
      actor?: Actor;
      /** Starts it paused: its first proposals wait for a debugger. */
      paused?: boolean;
    },
  ): Promise<HostedRun>;
  /**
   * Takes a stopped run's lease and resumes it; `RunLockedError` while another host holds it.
   * Without `paused`, as a debugger left it: paused when one held it, its breakpoints armed.
   */
  open(run: string, options?: { paused?: boolean }): Promise<HostedRun>;
  /** The runs this host advances. */
  runs(): HostedRun[];
  /** Stops renewing a run's lease without releasing it, as a dying host would: tests only. */
  abandon(run: string): Promise<void>;
  /** Stops advancing (every run's gate held, its writes settled) and releases every lease. */
  close(): Promise<void>;
};

const tick = () => new Promise((resolve) => setTimeout(resolve, 5));

export async function createNodeHost(options: NodeHostOptions): Promise<NodeHost> {
  const runStore = nodeRunStore(options.home);
  const { files } = runStore;
  const actor: Actor = options.actor ?? { kind: "person", id: userInfo().username };
  const lock = options.lock ?? leaseRunLock(runStore, options.lease);
  const clock = options.clock ?? systemClock();

  // The process library: published bundles by hash, and an index by name (core/library.ts).
  const library = filesProcessLibrary(files);
  const loader = library.loader;

  const history = createHistory(runStore, {
    // The run index is read at start: a first explorer connection finds it read (#231).
    runIndex: { warm: true },
    vcs: webrunVcs({ reflog: false }),
    ...(options.logTimeout !== undefined ? { logTimeout: options.logTimeout } : {}),
  });
  const views = createStateViews({ surfaces: requestSurfaces });
  const engine = createEngine({
    runStore,
    clock,
    loader,
    policy: options.policy,
    extensions: [history.extension, views.extension],
    ...(options.limits ? { limits: options.limits } : {}),
    ...(options.agents
      ? { agents: options.agents(loader, { recorded: recordedAdapter(recordedCalls(history)) }) }
      : {}),
  });

  /** When each run last did anything. */
  const lastEvent = new Map<string, number>();
  const touch = ({ run }: { run: string }) => {
    lastEvent.set(run, Date.now());
  };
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
    engine.bus.on(event, touch);
  }

  const hosted = new Map<string, HostedRun & { close(): Promise<void> }>();

  const host = async (handle: RunHandle, lease: RunLease) => {
    const id = handle.id;
    let ended = false;
    handle.finished.then(
      () => {
        ended = true;
      },
      () => {
        ended = true;
      },
    );
    // A lost lease: another host may advance the run now, so this one never commits again.
    lease.onLost(() => {
      handle.control.hold();
    });
    const { port1, port2 } = new MessageChannel();
    const client = new ClientStub(`${actor.kind}:${actor.id}`);
    const disconnect = await views.connect(id, actor, port1);
    client.connect(port2);
    touch({ run: id });

    const openRequests = (): OpenRequest[] => {
      const items = engine.data(id)?.list() ?? [];
      const out: OpenRequest[] = [];
      for (const { instance, record } of items) {
        if (record.type !== "request" || record.request.status !== "open") continue;
        out.push({
          instance,
          state: record.state,
          key: record.key,
          surface: surfaceIdOf(instance, record),
          request: record.request,
        });
      }
      return out;
    };

    const run: HostedRun & { close(): Promise<void> } = {
      id,
      handle,
      lease,
      client,
      async settle({ idle = 300 } = {}) {
        for (;;) {
          if (ended) return "ended";
          const quiet = Date.now() - (lastEvent.get(id) ?? 0);
          // Quiet with a request open: it waits for an answer. Quiet much longer, and resting: for
          // anything else (a timer, a child). A job at work (an agent call, a long handler) is
          // not a wait, however quiet it is (statewalker-fsm#301), in any instance: a request one
          // child opened while a sibling's agent call runs is not one yet (statewalker-fsm#361).
          if (
            quiet >= idle &&
            engine.working(id).length === 0 &&
            (openRequests().length > 0 || (quiet >= idle * 10 && engine.rests(id)))
          ) {
            return "waiting";
          }
          await tick();
        }
      },
      openRequests,
      async answer(request, write) {
        const found = openRequests().find(
          (r) =>
            r.key === request ||
            r.surface === request ||
            requestAddressOf(r.instance, r) === request,
        );
        if (!found) {
          const open = openRequests().map((r) => r.surface);
          throw new Error(`no open request "${request}" in run ${id}; open: ${open.join(", ")}`);
        }
        // A write needs the surface's version as its base (a submit without one is refused
        // stale): wait until the client has it, not only the surface.
        for (let i = 0; i < 400 && client.version(found.surface) === undefined; i++) await tick();
        const outcome = await client.write(found.surface, REQUEST_PATHS.answer, write);
        if (outcome.accepted) {
          // Accepted by the hub; recorded once the engine closed the request.
          const stillOpen = () => openRequests().some((r) => r.surface === found.surface);
          for (let i = 0; i < 2000 && stillOpen() && !ended; i++) await tick();
        }
        touch({ run: id });
        return outcome;
      },
      async close() {
        // Held, it commits nothing new; what it was writing settles before the lease goes.
        handle.control.hold();
        for (let i = 0; i < 400 && Date.now() - (lastEvent.get(id) ?? 0) < 200; i++) await tick();
        disconnect();
        client.close();
        port1.close();
        port2.close();
        await lease.release();
        hosted.delete(id);
      },
    };
    hosted.set(id, run);
    return run;
  };

  const take = async (run: string) => {
    const lease = await lock.acquire(run);
    if (!lease) throw new RunLockedError(run);
    return lease;
  };

  const api = createEngineApi({
    engine,
    history,
    library,
    start: async (starter, request) =>
      (
        await self.start(request.hash, {
          actor: starter,
          ...(request.parameters ? { parameters: request.parameters } : {}),
          ...(request.runId ? { runId: request.runId } : {}),
          ...(request.paused ? { paused: true } : {}),
        })
      ).handle,
    // An alternative is written once this host holds its lease, then hosted like any run.
    resume: async (_actor, run, { paused, prepare }) => {
      const lease = await take(run);
      try {
        await prepare();
        return (await host(await history.resume(run, { paused: paused === true }), lease)).handle;
      } catch (error) {
        await lease.release();
        throw error;
      }
    },
  });

  const self: NodeHost = {
    home: runStore.rootDir,
    actor,
    engine,
    history,
    views,
    api,
    async publish(bundles) {
      await library.publish(bundles);
    },
    resolve: (process) => library.resolve(process),
    async start(process, { parameters, runId, actor: starter, paused } = {}) {
      const hash = await self.resolve(process);
      const id = runId ?? crypto.randomUUID();
      // Checked before the lease file is named after it (the engine checks it again).
      if (!isRunId(id)) throw new RunIdError(id, "is not a valid run id");
      const lease = await take(id);
      try {
        const handle = await engine.start({
          process: hash,
          actor: starter ?? actor,
          runId: id,
          ...(parameters ? { parameters } : {}),
          ...(paused ? { paused: true } : {}),
        });
        return await host(handle, lease);
      } catch (error) {
        await lease.release();
        throw error;
      }
    },
    async open(run, { paused } = {}) {
      if (!isRunId(run)) throw new RunIdError(run, "is not a valid run id");
      const existing = hosted.get(run);
      if (existing) return existing;
      const lease = await take(run);
      try {
        let hostedRun: HostedRun | undefined;
        await resumeWithRunControl(engine, run, {
          ...(paused !== undefined ? { paused } : {}),
          resume: async (hold) => {
            hostedRun = await host(await history.resume(run, { paused: hold }), lease);
            return hostedRun.handle;
          },
        });
        return hostedRun as HostedRun;
      } catch (error) {
        await lease.release();
        throw error;
      }
    },
    runs: () => [...hosted.values()],
    async abandon(run) {
      const r = hosted.get(run);
      if (r) abandonLease(r.lease);
    },
    async close() {
      await Promise.all([...hosted.values()].map((run) => run.close()));
    },
  };

  // Through the engine API, as the host's actor: each run as a debugger left it. A run another
  // host holds, or one that ended since its last commit, is not this host's to advance.
  if (options.resumeRuns) await resumeRunning(api, actor);
  return self;
}
