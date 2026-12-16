// The workerd sweep's worker (statewalker-root#773), run by workerd-point.ts through Miniflare.
// Each point runs the harness's scenario (src/conformance/scale-harness.ts) in one Durable Object,
// composed as the entry's objects compose their engine (src/durable-object):
//
// - `ScaleEngine`, as `EngineObject`: every run of a tenant in the object's own SQLite storage;
// - `ScaleRun`, as `RunObject`: one run in the object's storage, its run index mounted from a
//   run directory object (`ScaleDirectory`, one per point); a run object holds one run, so the runs
//   dimension is the engine object's.
//
// As the entry's objects, a point's object carries one slice of its run per event
// (statewalker-fsm#295, `EVENT_SLICE`): its first request starts the scenario under its engines'
// pacer, and each later request of the host (standing in for the object's alarm) begins the next
// slice (events.ts). Processes load through the Worker Loader; the build's bundler is the Node
// sweep's esbuild (the BUNDLER service). The store yields to the event loop every 25 ms, so the sweep's inspector can
// sample the isolate's heap (yielding.ts).
import { type PointResult, runShape, type ShapeMeasures } from "../../../src/conformance/index.ts";
import { RUN_INDEX, type RunStore } from "../../../src/core/index.ts";
import type { Bundler } from "../../../src/definitions/index.ts";
import {
  type DurableObjectStateLike,
  mountedRunStore,
  RunDirectory,
  runDirectoryClient,
  sqlRunStore,
  type WorkerLoaderLike,
  workerLoaderProcessLoader,
} from "../../../src/durable-object/index.ts";
import { eventsOf, type ScenarioEvents } from "./events.ts";
import {
  BUNDLER_URL,
  decodeBundleFailure,
  decodePointRequest,
  type EventResponse,
  encodeEventResponse,
  pointOfUrl,
} from "./workerd-protocol.ts";
import { yieldingRunStore } from "./yielding.ts";

type Namespace = {
  idFromName(name: string): unknown;
  get(id: unknown): { fetch(input: RequestInfo, init?: RequestInit): Promise<Response> };
};

type Env = {
  ENGINE: Namespace;
  RUN: Namespace;
  DIRECTORY: Namespace;
  LOADER: WorkerLoaderLike;
  BUNDLER: { fetch(url: string, init: RequestInit): Promise<Response> };
};

/** How often the store lets the event loop turn, for the heap's samples. */
const YIELD_EVERY_MS = 25;

function serviceBundler(env: Env): Bundler {
  return async (input) => {
    const response = await env.BUNDLER.fetch(BUNDLER_URL, {
      method: "POST",
      body: JSON.stringify(input),
    });
    if (response.ok) return response.text();
    throw new Error(decodeBundleFailure(await response.text()));
  };
}

const failureOf = (error: unknown): PointResult => {
  const message = error instanceof Error ? error.message : String(error);
  return { failure: { kind: "error", message: message.slice(0, 300) } };
};

/** A point in its object: its first request starts it, each later one is its next event. */
class PointEvents {
  private events?: ScenarioEvents<ShapeMeasures>;

  constructor(
    private readonly env: Env,
    /** The point's run store, by the point's name. */
    private readonly store: (point: string) => RunStore,
  ) {}

  async fetch(request: Request): Promise<Response> {
    const point = pointOfUrl(request.url);
    if (!point) return new Response(`no point at ${request.url}`, { status: 404 });
    if (!point.next) {
      if (this.events) return new Response("the point has started", { status: 409 });
      const { shape, slice } = decodePointRequest(await request.text());
      this.events = eventsOf(slice, (pacer) =>
        runShape(
          {
            bundler: serviceBundler(this.env),
            runStore: () => yieldingRunStore(this.store(point.id), { everyMs: YIELD_EVERY_MS }),
            loader: (bundles) =>
              workerLoaderProcessLoader({
                loader: this.env.LOADER,
                source: async (hash) => bundles.get(hash),
              }),
            pacer,
          },
          shape,
        ),
      );
    } else if (!this.events) {
      return new Response("the point has not started", { status: 409 });
    }
    let response: EventResponse;
    try {
      const outcome = await this.events.next();
      response = outcome.done ? { measures: outcome.value } : { spent: true };
    } catch (error) {
      response = failureOf(error);
    }
    return new Response(encodeEventResponse(response));
  }
}

/** As `EngineObject`: the runs of a tenant in the object's SQLite storage. */
export class ScaleEngine {
  private readonly point: PointEvents;
  constructor(state: DurableObjectStateLike, env: Env) {
    this.point = new PointEvents(env, () => sqlRunStore(state.storage));
  }
  fetch(request: Request) {
    return this.point.fetch(request);
  }
}

/** As `RunObject`: one run in the object's storage, the run index in the point's directory. */
export class ScaleRun {
  private readonly point: PointEvents;
  constructor(state: DurableObjectStateLike, env: Env) {
    this.point = new PointEvents(env, (point) => {
      // A directory per point: the points of one workerd number their runs alike.
      const directory = runDirectoryClient(env.DIRECTORY.get(env.DIRECTORY.idFromName(point)));
      return mountedRunStore(sqlRunStore(state.storage), { [RUN_INDEX]: directory.indexFiles });
    });
  }
  fetch(request: Request) {
    return this.point.fetch(request);
  }
}

/** A run directory: one object per point. */
export class ScaleDirectory {
  readonly directory: RunDirectory;
  constructor(state: DurableObjectStateLike) {
    this.directory = new RunDirectory(state);
  }
  fetch(request: Request) {
    return this.directory.fetch(request);
  }
}

export default {
  /** A point's request (workerd-protocol.ts), to the object of its kind and name. */
  async fetch(request: Request, env: Env): Promise<Response> {
    const point = pointOfUrl(request.url);
    if (!point) return new Response(`no point at ${request.url}`, { status: 404 });
    const namespace = point.object === "engine" ? env.ENGINE : env.RUN;
    const stub = namespace.get(namespace.idFromName(point.id));
    return stub.fetch(new Request(request.url, { method: "POST", body: await request.text() }));
  },
};
