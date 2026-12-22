// The Miniflare options of the test workers (Miniflare 5, statewalker/statewalker-fsm#459): one
// worker, from one bundled ES module, with SQLite-backed Durable Objects. The workerd harness
// (harness.ts) and the scale sweep's point (../scale/sweep/workerd-point.ts) both start workerd
// through it, so the shape Miniflare takes is written in this one place.
//
// Miniflare 5 takes `workers: [{ config: { manifest, env, exports }, dev }]`. Its converter from
// the v4 shape (`convertV4MiniflareOptions`) drops `durableObjectsPersist`, so the harness's
// restarts would lose their storage: this module writes the v5 shape itself.
import type { MiniflareOptions } from "miniflare";

type WorkerConfig = MiniflareOptions["workers"][number]["config"];
type Binding = NonNullable<WorkerConfig["env"]>[string];
type Export = NonNullable<WorkerConfig["exports"]>[string];
type JsonBinding = Extract<Binding, { type: "json" }>;

/** A service the worker calls, answered in Node. */
export type NodeService = Extract<Binding, { type: "fetcher"; handler: unknown }>["handler"];

export type TestWorker = {
  /** The worker's name (Miniflare's `scriptName` of its objects, `core:user:<name>` its isolate). */
  name: string;
  /** The worker's code: one ES module. */
  module: string;
  compatibilityDate: string;
  /** Durable Object bindings: binding name → exported class, each SQLite-backed. */
  durableObjects: Record<string, string>;
  /** JSON bindings. */
  json?: Record<string, unknown>;
  /** R2 buckets, kept by Miniflare: binding names. */
  r2Buckets?: string[];
  /** Worker Loader bindings: binding names. */
  workerLoaders?: string[];
  /** Service bindings answered in Node. */
  services?: Record<string, NodeService>;
};

export type TestWorkerdOptions = {
  /**
   * A folder that keeps the Durable Objects' storage, so a workerd started on it later (a
   * restart) finds it. Without it the storage lives until `dispose`.
   */
  persist?: string;
  /** The inspector's port (the scale sweep samples the isolate's heap through it). */
  inspectorPort?: number;
};

/** The Miniflare options that run `worker` alone. */
export function miniflareOptions(
  worker: TestWorker,
  options: TestWorkerdOptions = {},
): MiniflareOptions {
  const env: Record<string, Binding> = {};
  for (const [name, value] of Object.entries(worker.json ?? {})) {
    env[name] = { type: "json", value: value as JsonBinding["value"] };
  }
  for (const name of worker.r2Buckets ?? []) env[name] = { type: "r2", name };
  for (const name of worker.workerLoaders ?? []) env[name] = { type: "worker-loader" };
  for (const [name, handler] of Object.entries(worker.services ?? {})) {
    env[name] = { type: "fetcher", handler };
  }
  const exports: Record<string, Export> = {};
  for (const [binding, className] of Object.entries(worker.durableObjects)) {
    env[binding] = { type: "durable-object", worker: worker.name, exportName: className };
    exports[className] = { type: "durable-object", storage: "sqlite" };
  }
  return {
    ...(options.persist ? { resourcePersistencePath: options.persist } : {}),
    ...(options.inspectorPort !== undefined ? { inspectorPort: options.inspectorPort } : {}),
    logRequests: false,
    workers: [
      {
        config: {
          name: worker.name,
          compatibilityDate: worker.compatibilityDate,
          manifest: {
            mainModule: "worker.js",
            modules: { "worker.js": { type: "esm", contents: worker.module } },
          },
          env,
          exports,
        },
      },
    ],
  };
}
