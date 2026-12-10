// The Node host: one folder (its home) holds the run store, the published bundles and the run
// leases. The host advances a run only while it holds the run's lease; any host reads any run.
//
//   <home>/runs/…, <home>/index/runs/…    run repositories and the run index (see core/layout.ts)
//   <home>/bundles/<hash>/…               published bundles, by definition hash
//   <home>/index/processes/<name>.json    {"name", "hashes": [oldest … newest]}
//   <home>/locks/<run>.lease              run leases (lease.ts)
import { userInfo } from "node:os";
import { ClientStub, type WriteOutcome } from "@statewalker/shared-views";
import { webrunVcs } from "../adapters/vcs/index.ts";
import {
  type AccessPolicy,
  type Actor,
  type AnswerWrite,
  type Clock,
  createEngine,
  type Engine,
  type EngineLimits,
  type InputRequest,
  importLoader,
  type RunHandle,
  type RunLease,
  type RunLock,
  systemClock,
} from "../core/index.ts";
import { bundleFiles, type ProcessBundle } from "../definitions/index.ts";
import { createHistory, type History } from "../history/index.ts";
import { createStateViews, type StateViews, surfaceIdOf } from "../hitl/index.ts";
import { requestSurfaces } from "../views/index.ts";
import { abandonLease, type LeaseOptions, leaseRunLock } from "./lease.ts";
import { nodeRunStore } from "./run-store.ts";

/** Another host holds the run's lease: the run may be read, not advanced here. */
export class RunLockedError extends Error {
  readonly run: string;
  constructor(run: string) {
    super(`run ${run} is advanced by another host (its lease is held); it can only be read`);
    this.name = "RunLockedError";
    this.run = run;
  }
}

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
  /** The scan at start: resume every unfinished run whose lease is free (a long-lived host). */
  resumeRuns?: boolean;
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
   * and a request is open (or for `10 × idle` ms without one: a timer, a long handler).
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
  /** Publishes bundles: each by hash, and its name's index. Nothing is ever removed. */
  publish(bundles: ProcessBundle[]): Promise<void>;
  /** A process's definition hash: a published name's newest, or a published hash itself. */
  resolve(process: string): Promise<string>;
  /** Starts a published process (by name or hash). */
  start(
    process: string,
    options?: { parameters?: Record<string, unknown>; runId?: string },
  ): Promise<HostedRun>;
  /** Takes a stopped run's lease and resumes it; `RunLockedError` while another host holds it. */
  open(run: string): Promise<HostedRun>;
  /** The runs this host advances. */
  runs(): HostedRun[];
  /** Stops renewing a run's lease without releasing it, as a dying host would: tests only. */
  abandon(run: string): Promise<void>;
  /** Stops advancing (every run's gate held, its writes settled) and releases every lease. */
  close(): Promise<void>;
};

const encoder = new TextEncoder();
const decoder = new TextDecoder();
const toJson = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;
const HASH = /^[0-9a-f]{64}$/;
const tick = () => new Promise((resolve) => setTimeout(resolve, 5));

export async function createNodeHost(options: NodeHostOptions): Promise<NodeHost> {
  const runStore = nodeRunStore(options.home);
  const { files } = runStore;
  const actor: Actor = options.actor ?? { kind: "person", id: userInfo().username };
  const lock = options.lock ?? leaseRunLock(runStore, options.lease);
  const clock = options.clock ?? systemClock();

  const readText = async (path: string) => {
    if (!(await files.exists(path))) return undefined;
    let text = "";
    for await (const bytes of files.read(path)) text += decoder.decode(bytes, { stream: true });
    return text + decoder.decode();
  };
  const writeText = (path: string, text: string) => files.write(path, [encoder.encode(text)]);
  const indexOf = (name: string) => `/index/processes/${name}.json`;

  const loader = importLoader(async (hash) => {
    if (!HASH.test(hash)) return undefined;
    const folder = `/bundles/${hash}`;
    if (!(await files.exists(folder))) return undefined;
    const out: Record<string, string> = {};
    for await (const entry of files.list(folder, { recursive: true })) {
      if (entry.kind !== "file") continue;
      out[entry.path.slice(folder.length + 1)] = (await readText(entry.path)) ?? "";
    }
    return out;
  });

  const history = createHistory(runStore, {
    vcs: webrunVcs(),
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
          // Quiet with a request open: it waits for an answer. Quiet much longer: for anything
          // else (a timer, a long handler).
          if (quiet >= idle && (openRequests().length > 0 || quiet >= idle * 10)) {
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
            `${r.instance}/${r.state}/${r.key}` === request,
        );
        if (!found) {
          const open = openRequests().map((r) => r.surface);
          throw new Error(`no open request "${request}" in run ${id}; open: ${open.join(", ")}`);
        }
        for (let i = 0; i < 400 && !client.surfaceIds().includes(found.surface); i++) await tick();
        const outcome = await client.write(found.surface, "/answer", write);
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

  const self: NodeHost = {
    home: runStore.rootDir,
    actor,
    engine,
    history,
    views,
    async publish(bundles) {
      for (const bundle of bundles) {
        const { hash, name } = bundle.manifest;
        const folder = `/bundles/${hash}`;
        if (!(await files.exists(folder))) {
          for (const [path, text] of Object.entries(bundleFiles(bundle))) {
            await writeText(`${folder}/${path}`, text);
          }
        }
        const index = JSON.parse((await readText(indexOf(name))) ?? "null") ?? {
          name,
          hashes: [],
        };
        if (index.hashes[index.hashes.length - 1] !== hash) {
          index.hashes = [...index.hashes.filter((h: string) => h !== hash), hash];
          await writeText(indexOf(name), toJson(index));
        }
      }
    },
    async resolve(process) {
      if (HASH.test(process) && (await files.exists(`/bundles/${process}`))) return process;
      const index = JSON.parse((await readText(indexOf(process))) ?? "null");
      const hash = index?.hashes?.[index.hashes.length - 1];
      if (!hash) throw new Error(`no published process "${process}"`);
      return hash;
    },
    async start(process, { parameters, runId } = {}) {
      const hash = await self.resolve(process);
      const id = runId ?? crypto.randomUUID();
      const lease = await take(id);
      try {
        const handle = await engine.start({
          process: hash,
          actor,
          runId: id,
          ...(parameters ? { parameters } : {}),
        });
        return await host(handle, lease);
      } catch (error) {
        await lease.release();
        throw error;
      }
    },
    async open(run) {
      const existing = hosted.get(run);
      if (existing) return existing;
      const lease = await take(run);
      try {
        return await host(await history.resume(run), lease);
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

  if (options.resumeRuns) {
    for (const entry of await history.runs({ status: "running" })) {
      try {
        await self.open(entry.run);
      } catch {
        // Held by another host, or ended since its last commit: not this host's to advance.
      }
    }
  }
  return self;
}
