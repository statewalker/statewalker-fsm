// The apps' default workerd host, over one Durable Object per run (statewalker/statewalker-root#770,
// statewalker/statewalker-fsm#392): the spec's design. The host of one object per tenant (host.ts,
// `EngineObject`) stays as the second shape, for a single-tenant deployment and CellB. A Worker
// serving an app's build (the explorer's or the debugger's) from its static assets, the engine
// file, and two kinds of WebSockets:
//
//   /connect              the run directory (`RunDirectory`): the explorer, the engine API spanning
//                         the run objects, and a definition's debugger (Start)
//   /runs/<run>/connect   the run's own object (`RunObject`): its views (with their file transfers)
//                         and its debugger, read-only once the run ended
//
// The directory publishes the app's library file at start. Run objects reach each other and the
// directory through their stubs; nothing but the two kinds of WebSockets is routed from outside.
// One tenant, one person: a local, single-user host, as the page's Worker is.
//
// Bindings: DIRECTORY (Durable Object class FsmDirectory, SQLite), RUN (class FsmRun, SQLite),
// LOADER (Worker Loader), ASSETS (the app's build), HOSTS (optional: the host names a deployment
// answers to; a local host answers only to localhost, 127.0.0.1 and [::1]; connect.ts), ARCHIVE
// (optional: the R2 bucket of the run objects' archive store, where an archived run's bundle goes,
// statewalker/statewalker-fsm#451; without it, a folder of
// each run object's own storage, so a local host archives with no cloud account).
import {
  type Actor,
  createAgents,
  ENGINE_FILE,
  encodeEngineFile,
  isRunId,
  scriptedAdapter,
  singleUserPolicy,
} from "@statewalker/fsm.process";
import {
  type DurableObjectStateLike,
  type FetcherLike,
  type HibernatableWebSocketLike,
  objectArchive,
  type R2BucketLike,
  RunDirectory,
  RunObject,
  r2ArchiveStore,
  type WorkerLoaderLike,
} from "@statewalker/fsm.process/durable-object";
import { decodeLibrary, LIBRARY_FILE } from "../src/library-file.ts";
import { mayConnect } from "./connect.ts";

type Fetcher = { fetch(request: Request | string, init?: RequestInit): Promise<Response> };
type Namespace = { idFromName(name: string): unknown; get(id: unknown): Fetcher };

type Env = {
  DIRECTORY: Namespace;
  RUN: Namespace;
  LOADER: WorkerLoaderLike;
  ASSETS: Fetcher;
  /** The host names a deployment answers to, comma-separated; local names only when unset. */
  HOSTS?: string;
  /** The R2 bucket of the archive; the object's own storage when unset. */
  ARCHIVE?: R2BucketLike;
};

/** The one person of a local host. */
const me: Actor = { kind: "person", id: "me" };
const policy = singleUserPolicy(me);
/** The directory's WebSocket beside the page, and a run's, as the engine file names them. */
const CONNECT = "connect";
const RUNS = "runs/{run}/connect";

const directoryOf = (env: Env) => env.DIRECTORY.get(env.DIRECTORY.idFromName("directory"));
const runObjectOf = (env: Env) => (run: string) =>
  env.RUN.get(env.RUN.idFromName(run)) as FetcherLike;
/** Every call between the objects is the one person's (`actorOf` gives it). */
const actorHeaders = () => ({});

/** The run directory: one object. */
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
  fetch(request: Request) {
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

/** A run's object. */
export class FsmRun {
  readonly run: RunObject;
  constructor(ctx: DurableObjectStateLike, env: Env) {
    this.run = new RunObject(ctx, {
      policy,
      loader: env.LOADER,
      directory: directoryOf(env) as FetcherLike,
      actorOf: () => me,
      federation: { runObject: runObjectOf(env), actorHeaders },
      debugger: { maxTracks: 20 },
      // The archive store: the ARCHIVE bucket, or a folder of the object's own storage.
      archive: env.ARCHIVE ? r2ArchiveStore(env.ARCHIVE) : objectArchive(),
      // Agent states play the processes' scripted stand-ins (`scripted/`): no agent CLI runs here.
      agents: (loader) => createAgents({ adapters: { scripted: scriptedAdapter({ loader }) } }),
    });
  }
  fetch(request: Request) {
    return this.run.fetch(request);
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

/** The names a deployment answers to (`HOSTS`, comma-separated); the local ones when unset. */
const hostsOf = (env: Env) =>
  env.HOSTS ? env.HOSTS.split(",").map((name) => name.trim()) : undefined;

const RUN_SOCKET = /^\/runs\/([^/]+)\/connect$/;

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const path = new URL(request.url).pathname;
    if (path === `/${ENGINE_FILE}`) {
      return new Response(encodeEngineFile({ connect: CONNECT, runs: RUNS }), {
        headers: { "content-type": "application/json", "cache-control": "no-store" },
      });
    }
    const runSocket = path.match(RUN_SOCKET);
    if (path === `/${CONNECT}` || runSocket) {
      // Every connection is the host's one person: only the host's own pages under its own names
      // (and programs, which send no Origin) may open one, never another site's page.
      if (!mayConnect(request, hostsOf(env))) return new Response("forbidden", { status: 403 });
      if (!runSocket) return directoryOf(env).fetch(request);
      const run = decodeURIComponent(runSocket[1]);
      if (!isRunId(run)) return new Response("not a run id", { status: 400 });
      return env.RUN.get(env.RUN.idFromName(run)).fetch(request);
    }
    return env.ASSETS.fetch(request);
  },
};
