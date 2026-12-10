// PROTOTYPE (statewalker-root#687, aspect 4): the workerd test worker plus `/checkpoint`, which runs
// the checkpoint bench inside a Durable Object on its SQLite run store, processes through the
// Worker Loader. One object per `test` name keeps its store between calls (run, then reload).

import { sqlRunStore, workerLoaderProcessLoader } from "../../src/durable-object/index.ts";
import base, { PortHarness as BaseHarness, serviceBundler } from "../workerd/worker.ts";
import {
  type BenchHost,
  checkIdentical,
  type Env,
  environment,
  type Mode,
  reload,
  runSteps,
  type Workload,
} from "./bench.ts";

export * from "../workerd/worker.ts";

type Request687 = {
  suite: "checkpoint";
  test: string;
  op: "run" | "reload" | "identical";
  mode: Mode;
  workload: Workload;
  steps: number;
};

export class PortHarness extends BaseHarness {
  env687?: Env;

  async fetch(request: Request): Promise<Response> {
    const body = (await request.clone().json()) as Request687;
    if (body.suite !== "checkpoint") return super.fetch(request);
    try {
      const env = this.env as unknown as Parameters<typeof serviceBundler>[0];
      const host: BenchHost = {
        bundler: serviceBundler(env),
        runStore: () => sqlRunStore(this.state.storage),
        loader: (bundles) =>
          workerLoaderProcessLoader({
            loader: env.LOADER,
            source: async (hash) => bundles.get(hash),
          }),
        now: () => Date.now(),
      };
      if (body.op === "identical") {
        // Each reload needs a fresh store: one folder per environment, in this object's store.
        let n = 0;
        const store = sqlRunStore(this.state.storage);
        const folderHost: BenchHost = {
          ...host,
          runStore: () => inFolder(store, `/id-${++n}`),
        };
        return Response.json(
          await checkIdentical(folderHost, body.mode as never, body.workload, body.steps),
        );
      }
      if (body.op === "run") {
        this.env687 = await environment(host, body.workload);
        return Response.json(
          await runSteps(host, this.env687, body.mode, body.workload, body.steps),
        );
      }
      if (!this.env687) throw new Error("no run in this object");
      // A new engine and history over the same store, in the same object.
      return Response.json(await reload(host, this.env687, body.mode));
    } catch (error) {
      const e = error as Error;
      return Response.json({ error: `${e?.stack ?? e}` }, { status: 500 });
    }
  }
}

/** A run store in `folder` of the object's SQLite store (the base worker's helper, not exported). */
function inFolder(store: ReturnType<typeof sqlRunStore>, folder: string) {
  const f = store.files;
  const inner = (path: string) => `${folder}${path.startsWith("/") ? path : `/${path}`}`;
  const outer = (path: string) => path.slice(folder.length) || "/";
  const files = {
    read: (path: string, options?: { start?: number; length?: number }) =>
      f.read(inner(path), options),
    write: (path: string, content: Parameters<typeof f.write>[1]) => f.write(inner(path), content),
    async *list(path: string, options?: { recursive?: boolean; after?: string }) {
      const after = options?.after === undefined ? undefined : inner(options.after);
      for await (const e of f.list(inner(path), { ...options, after })) {
        yield { ...e, path: outer(e.path) };
      }
    },
    exists: (path: string) => f.exists(inner(path)),
    remove: (path: string) => f.remove(inner(path)),
    mkdir: (path: string) => f.mkdir(inner(path)),
    stats: (path: string) => f.stats(inner(path)),
    move: (a: string, b: string) => f.move(inner(a), inner(b)),
    copy: (a: string, b: string) => f.copy(inner(a), inner(b)),
  };
  return { files, append: (path: string, bytes: Uint8Array) => store.append(inner(path), bytes) };
}

export default {
  async fetch(request: Request, env: unknown): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/checkpoint") {
      const body = await request.text();
      const { test } = JSON.parse(body) as { test: string };
      const ns = (
        env as {
          HARNESS: {
            idFromName(n: string): unknown;
            get(id: unknown): { fetch(r: Request): Promise<Response> };
          };
        }
      ).HARNESS;
      return ns
        .get(ns.idFromName(test))
        .fetch(new Request("http://harness/", { method: "POST", body }));
    }
    return (base as { fetch(r: Request, e: unknown): Promise<Response> }).fetch(request, env);
  },
};
