// The workerd sweep's worker (statewalker-root#773), run by workerd-point.ts through Miniflare.
// Each point runs the harness's scenario (src/conformance/scale-harness.ts) in one Durable Object,
// composed as the entry's objects compose their engine (src/durable-object):
//
// - `ScaleEngine`, as `EngineObject`: every run of a tenant in the object's own SQLite storage;
// - `ScaleRun`, as `RunObject`: one run in the object's storage, its run index mounted from the
//   host's run directory object (`ScaleDirectory`); a run object holds one run, so the runs
//   dimension is the engine object's.
//
// Processes load through the Worker Loader; the build's bundler is the Node sweep's esbuild (the
// BUNDLER service). The store yields to the event loop every 25 ms, so the sweep's inspector can
// sample the isolate's heap (yielding.ts).
import { runShape } from "../../../src/conformance/index.ts";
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
import {
  BUNDLER_URL,
  decodeBundleFailure,
  decodePointRequest,
  encodePointResponse,
  objectOfPointUrl,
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

/** Runs one point on `store` in this object; answers its measures or why it failed. */
async function point(env: Env, request: Request, store: () => RunStore): Promise<Response> {
  const shape = decodePointRequest(await request.text());
  try {
    const measures = await runShape(
      {
        bundler: serviceBundler(env),
        runStore: () => yieldingRunStore(store(), { everyMs: YIELD_EVERY_MS }),
        loader: (bundles) =>
          workerLoaderProcessLoader({
            loader: env.LOADER,
            source: async (hash) => bundles.get(hash),
          }),
      },
      shape,
    );
    return new Response(encodePointResponse({ measures }));
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return new Response(
      encodePointResponse({ failure: { kind: "error", message: message.slice(0, 300) } }),
    );
  }
}

/** As `EngineObject`: the runs of a tenant in the object's SQLite storage. */
export class ScaleEngine {
  constructor(
    private readonly state: DurableObjectStateLike,
    private readonly env: Env,
  ) {}
  fetch(request: Request) {
    return point(this.env, request, () => sqlRunStore(this.state.storage));
  }
}

/** As `RunObject`: one run in the object's storage, the run index in the run directory. */
export class ScaleRun {
  constructor(
    private readonly state: DurableObjectStateLike,
    private readonly env: Env,
  ) {}
  fetch(request: Request) {
    const directory = runDirectoryClient(
      this.env.DIRECTORY.get(this.env.DIRECTORY.idFromName("directory")),
    );
    return point(this.env, request, () =>
      mountedRunStore(sqlRunStore(this.state.storage), { [RUN_INDEX]: directory.indexFiles }),
    );
  }
}

/** The host's run directory: one object. */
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
  /** `POST /<engine|run>` with the shape: the point, in a fresh object of that class. */
  async fetch(request: Request, env: Env): Promise<Response> {
    const object = objectOfPointUrl(request.url);
    if (!object) return new Response(`no object at ${request.url}`, { status: 404 });
    const namespace = object === "engine" ? env.ENGINE : env.RUN;
    const stub = namespace.get(namespace.idFromName(crypto.randomUUID()));
    return stub.fetch(new Request("http://scale/", { method: "POST", body: await request.text() }));
  },
};
