// statewalker-fsm#415 prototype "shallow" (throwaway): workerd-runs (workerd/runs-host.ts) with a
// seed route, the restart's copy mode from the binding RESTART_MODE, and a stats route counting
// what goes between the objects.
import {
  type Actor,
  createAgents,
  ENGINE_FILE,
  encodeEngineFile,
  scriptedAdapter,
  singleUserPolicy,
} from "@statewalker/fsm.process";
import {
  type DurableObjectStateLike,
  type FetcherLike,
  type HibernatableWebSocketLike,
  objectArchive,
  RunDirectory,
  RunObject,
  type WorkerLoaderLike,
} from "@statewalker/fsm.process/durable-object";
import {
  backfillCopy,
  objectFetch,
  resetShallowStats,
  shallowStats,
} from "../../../../packages/fsm.process/src/durable-object/restart-shallow.ts";
import { decodeLibrary, LIBRARY_FILE } from "../../src/library-file.ts";
import { splitBatch, writeBatch } from "../scale/store-transfer.ts";

type Fetcher = { fetch(request: Request | string, init?: RequestInit): Promise<Response> };
type Namespace = { idFromName(name: string): unknown; get(id: unknown): Fetcher };
type Env = {
  DIRECTORY: Namespace;
  RUN: Namespace;
  LOADER: WorkerLoaderLike;
  ASSETS: Fetcher;
  RESTART_MODE?: string;
  PREFETCH?: string;
  WORKING?: string;
};

const SEED_PATH = "/__seed";
const me: Actor = { kind: "person", id: "me" };
const policy = singleUserPolicy(me);
const directoryOf = (env: Env) => env.DIRECTORY.get(env.DIRECTORY.idFromName("directory"));

/** Calls between objects (run object to run object), counted in this isolate. */
const between = {
  requests: [] as Array<{ to: string; path: string; ms: number; bytes: number }>,
  /** The original's object unreachable (a stub's fetch throws), to see what a lazy read does. */
  down: false,
};

/** A run object's stub whose calls are counted: requests, response bytes, wall time. */
const runObjectOf = (env: Env) => (run: string) => {
  const stub = env.RUN.get(env.RUN.idFromName(run));
  return {
    async fetch(input: string | Request, init?: RequestInit) {
      const begin = Date.now();
      const url = typeof input === "string" ? input : input.url;
      const path = new URL(url).pathname;
      if (between.down && run === "scale-0") {
        between.requests.push({ to: run, path, ms: 0, bytes: 0 });
        throw new Error("Network connection lost.");
      }
      const response = await stub.fetch(input, init);
      const row = { to: run, path, ms: 0, bytes: 0 };
      between.requests.push(row);
      if (!response.body) {
        row.ms = Date.now() - begin;
        return response;
      }
      const counted = response.body.pipeThrough(
        new TransformStream<Uint8Array, Uint8Array>({
          transform(chunk, controller) {
            row.bytes += chunk.length;
            row.ms = Date.now() - begin;
            controller.enqueue(chunk);
          },
          flush() {
            row.ms = Date.now() - begin;
          },
        }),
      );
      return new Response(counted, { status: response.status, headers: response.headers });
    },
  } as FetcherLike;
};
const actorHeaders = () => ({});

export class FsmDirectory {
  readonly directory: RunDirectory;
  constructor(ctx: DurableObjectStateLike, env: Env) {
    this.directory = new RunDirectory(ctx, {
      policy,
      actor: me,
      actorOf: () => me,
      runObject: runObjectOf(env),
      actorHeaders,
      bundles: async () => {
        const response = await env.ASSETS.fetch(`http://assets/${LIBRARY_FILE}`);
        if (!response.ok) throw new Error(`${LIBRARY_FILE}: ${response.status}`);
        return decodeLibrary(await response.text());
      },
      debugger: { maxTracks: 20 },
    });
  }
  async fetch(request: Request) {
    if (new URL(request.url).pathname === SEED_PATH) {
      return new Response(
        String(await writeBatch(this.directory.store.files, await request.text())),
      );
    }
    return this.directory.fetch(request);
  }
  webSocketMessage(ws: HibernatableWebSocketLike, message: string | ArrayBuffer) {
    return this.directory.webSocketMessage(ws, message);
  }
  webSocketClose(ws: HibernatableWebSocketLike) {
    return this.directory.webSocketClose(ws);
  }
  webSocketError(ws: HibernatableWebSocketLike) {
    return this.directory.webSocketClose(ws);
  }
}

export class FsmRun {
  readonly run: RunObject;
  readonly ctx: DurableObjectStateLike;
  readonly env: Env;
  constructor(ctx: DurableObjectStateLike, env: Env) {
    this.ctx = ctx;
    this.env = env;
    const mode = env.RESTART_MODE === "shallow" ? "shallow" : "bundle";
    this.run = new RunObject(ctx, {
      policy,
      loader: env.LOADER,
      directory: directoryOf(env) as FetcherLike,
      actorOf: () => me,
      federation: { runObject: runObjectOf(env), actorHeaders },
      debugger: { maxTracks: 20 },
      archive: objectArchive(),
      agents: (loader) => createAgents({ adapters: { scripted: scriptedAdapter({ loader }) } }),
      restartCopy: {
        mode,
        prefetch: env.PREFETCH !== "no",
        working: env.WORKING === "history" ? "history" : "all",
      },
      vcsTrace: (event) => {
        if (shallowStats.tracing) shallowStats.reads.push({ ...event, phase: shallowStats.phase });
      },
    });
  }
  async fetch(request: Request) {
    const url = new URL(request.url);
    if (url.pathname === SEED_PATH) {
      return new Response(String(await writeBatch(this.run.store.files, await request.text())));
    }
    if (url.pathname === "/__proto/down") {
      between.down = url.searchParams.get("on") === "1";
      return Response.json({ down: between.down });
    }
    if (url.pathname === "/__proto/backfill") {
      const begin = Date.now();
      try {
        const done = await backfillCopy(
          this.run.store.files,
          "scale-0",
          objectFetch(runObjectOf(this.env)("scale-0"), {}),
        );
        return Response.json({ ...done, ms: Date.now() - begin });
      } catch (error) {
        return Response.json({ error: String((error as Error).message) }, { status: 500 });
      }
    }
    if (url.pathname === "/__proto/stats") {
      const stats = {
        ...shallowStats,
        between: between.requests,
        databaseSize: (this.ctx.storage as unknown as { sql?: { databaseSize?: number } }).sql
          ?.databaseSize,
        files: await this.sizes(),
      };
      if (url.searchParams.get("reset")) {
        resetShallowStats(url.searchParams.get("trace") === "1");
        between.requests = [];
      }
      return Response.json(stats);
    }
    return this.run.fetch(request);
  }
  /** The bytes of the object's run store, by top folder of each run (`.git` apart). */
  private async sizes() {
    const files = this.run.store.files;
    const out: Record<string, { files: number; bytes: number }> = {};
    for await (const entry of files.list("/runs", { recursive: true })) {
      if (entry.kind !== "file") continue;
      const parts = entry.path.split("/");
      const key = `${parts[2]}/${parts[3] === ".git" ? `.git/${parts[4]}` : "work"}`;
      const stats = await files.stats(entry.path);
      const row = (out[key] ??= { files: 0, bytes: 0 });
      row.files++;
      row.bytes += stats?.kind === "file" ? (stats.size ?? 0) : 0;
    }
    return out;
  }
  alarm() {
    return this.run.alarm();
  }
  webSocketMessage(ws: HibernatableWebSocketLike, message: string | ArrayBuffer) {
    return this.run.webSocketMessage(ws, message);
  }
  webSocketClose(ws: HibernatableWebSocketLike) {
    return this.run.webSocketClose(ws);
  }
  webSocketError(ws: HibernatableWebSocketLike) {
    return this.run.webSocketClose(ws);
  }
}

const routeOf = (path: string) => /^\/runs\/([^/]+)\//.exec(path)?.[1] ?? "";

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;
    if (path === SEED_PATH && request.method === "POST") {
      let written = 0;
      for (const [run, batch] of splitBatch(await request.text(), routeOf)) {
        const object = run ? env.RUN.get(env.RUN.idFromName(run)) : directoryOf(env);
        const response = await object.fetch(
          new Request(`http://seed${SEED_PATH}`, { method: "POST", body: batch }),
        );
        const text = await response.text();
        if (!response.ok) return new Response(text, { status: response.status });
        written += Number(text);
      }
      return new Response(String(written));
    }
    const stats = /^\/__proto\/(stats|down|backfill)\/([^/]+)$/.exec(path);
    if (stats) {
      return env.RUN.get(env.RUN.idFromName(decodeURIComponent(stats[2]))).fetch(
        new Request(`http://proto/__proto/${stats[1]}${url.search}`),
      );
    }
    if (path === `/${ENGINE_FILE}`) {
      return new Response(
        encodeEngineFile({ connect: "connect", runs: "runs/{run}/connect" }),
        { headers: { "content-type": "application/json" } },
      );
    }
    if (path === "/connect") return directoryOf(env).fetch(request);
    return new Response("not found", { status: 404 });
  },
};
