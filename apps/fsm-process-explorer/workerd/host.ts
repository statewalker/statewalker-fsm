// The apps' second workerd host, of one engine object (statewalker/statewalker-root#768): the shape
// for a single-tenant deployment, and the one CellB runs. The apps' default host is run objects
// (runs-host.ts, statewalker/statewalker-fsm#392). A Worker that serves an app's build
// (the explorer's or the debugger's) from its static assets, the engine file telling the page its
// engine is here, and on `/connect` a WebSocket to the tenant's engine object (`EngineObject`: one
// Durable Object hosting the whole engine). The engine object publishes the app's library file at
// start. One tenant, one person: a local, single-user host, as the page's Worker is.
//
// Bindings: ENGINE (Durable Object class FsmEngine, SQLite), LOADER (Worker Loader), ASSETS (the
// app's build: Workers static assets, or any fetcher of its files), HOSTS (optional: the host
// names a deployment answers to; a local host answers only to localhost, 127.0.0.1 and [::1]),
// ARCHIVE (optional: the R2 bucket of the engine's archive store, where an archived run's bundle
// goes, statewalker/statewalker-fsm#451; without it, a folder of the
// object's own storage, so a local host archives with no cloud account).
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
  EngineObject,
  type HibernatableWebSocketLike,
  objectArchive,
  type R2BucketLike,
  r2ArchiveStore,
  type WorkerLoaderLike,
} from "@statewalker/fsm.process/durable-object";
import { decodeLibrary, LIBRARY_FILE } from "../src/library-file.ts";
import { mayConnect } from "./connect.ts";

type Fetcher = { fetch(request: Request | string): Promise<Response> };

type Env = {
  ENGINE: { idFromName(name: string): unknown; get(id: unknown): Fetcher };
  LOADER: WorkerLoaderLike;
  ASSETS: Fetcher;
  /** The host names a deployment answers to, comma-separated; local names only when unset. */
  HOSTS?: string;
  /** The R2 bucket of the archive; the object's own storage when unset. */
  ARCHIVE?: R2BucketLike;
};

/** The one person of a local host. */
const me: Actor = { kind: "person", id: "me" };
/** The WebSocket's path beside the page, as the engine file names it. */
const CONNECT = "connect";
/** The one tenant of a local host. */
const TENANT = "default";

export class FsmEngine {
  readonly engine: EngineObject;
  constructor(ctx: DurableObjectStateLike, env: Env) {
    this.engine = new EngineObject(ctx, {
      actor: me,
      policy: singleUserPolicy(me),
      loader: env.LOADER,
      actorOf: () => me,
      bundles: async () => {
        const response = await env.ASSETS.fetch(`http://assets/${LIBRARY_FILE}`);
        if (!response.ok) throw new Error(`${LIBRARY_FILE}: ${response.status}`);
        return decodeLibrary(await response.text());
      },
      debugger: { maxTracks: 20 },
      // The archive store: the ARCHIVE bucket, or a folder of the object's own storage.
      archive: env.ARCHIVE ? r2ArchiveStore(env.ARCHIVE) : objectArchive(),
      // Agent states play the processes' scripted stand-ins (`scripted/`): no agent CLI runs here.
      agents: (loader) => createAgents({ adapters: { scripted: scriptedAdapter({ loader }) } }),
    });
  }
  fetch(request: Request) {
    return this.engine.fetch(request);
  }
  alarm() {
    return this.engine.alarm();
  }
  webSocketMessage(ws: HibernatableWebSocketLike, message: string | ArrayBuffer) {
    return this.engine.webSocketMessage(ws, message);
  }
  webSocketClose(ws: HibernatableWebSocketLike) {
    return this.engine.webSocketClose(ws);
  }
  webSocketError(ws: HibernatableWebSocketLike) {
    return this.engine.webSocketClose(ws);
  }
}

export { mayConnect } from "./connect.ts";

/** The names a deployment answers to (`HOSTS`, comma-separated); the local ones when unset. */
const hostsOf = (env: Env) =>
  env.HOSTS ? env.HOSTS.split(",").map((name) => name.trim()) : undefined;

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const path = new URL(request.url).pathname;
    if (path === `/${ENGINE_FILE}`) {
      return new Response(encodeEngineFile({ connect: CONNECT }), {
        headers: { "content-type": "application/json", "cache-control": "no-store" },
      });
    }
    if (path === `/${CONNECT}`) {
      // Every connection is the host's one person: only the host's own pages under its own names
      // (and programs, which send no Origin) may open one, never another site's page.
      if (!mayConnect(request, hostsOf(env))) return new Response("forbidden", { status: 403 });
      return env.ENGINE.get(env.ENGINE.idFromName(TENANT)).fetch(request);
    }
    return env.ASSETS.fetch(request);
  },
};
