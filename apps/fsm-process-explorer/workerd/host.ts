// The apps' workerd host (statewalker/statewalker-root#768): a Worker that serves an app's build
// (the explorer's or the debugger's) from its static assets, the engine file telling the page its
// engine is here, and on `/connect` a WebSocket to the tenant's engine object (`EngineObject`: one
// Durable Object hosting the whole engine). The engine object publishes the app's library file at
// start. One tenant, one person: a local, single-user host, as the page's Worker is.
//
// Bindings: ENGINE (Durable Object class FsmEngine, SQLite), LOADER (Worker Loader), ASSETS (the
// app's build: Workers static assets, or any fetcher of its files).
import {
  type Actor,
  ENGINE_FILE,
  encodeEngineFile,
  singleUserPolicy,
} from "@statewalker/fsm-process.core";
import {
  type DurableObjectStateLike,
  EngineObject,
  type HibernatableWebSocketLike,
  type WorkerLoaderLike,
} from "@statewalker/fsm-process.core/durable-object";
import { decodeLibrary, LIBRARY_FILE } from "../src/library-file.ts";

type Fetcher = { fetch(request: Request | string): Promise<Response> };

type Env = {
  ENGINE: { idFromName(name: string): unknown; get(id: unknown): Fetcher };
  LOADER: WorkerLoaderLike;
  ASSETS: Fetcher;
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

/** No `Origin` (not a browser page), or the host's own. */
export function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  return origin === null || origin === new URL(request.url).origin;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const path = new URL(request.url).pathname;
    if (path === `/${ENGINE_FILE}`) {
      return new Response(encodeEngineFile({ connect: CONNECT }), {
        headers: { "content-type": "application/json", "cache-control": "no-store" },
      });
    }
    if (path === `/${CONNECT}`) {
      // Every connection is the host's one person: only the host's own pages (and programs that
      // are no browser page, which send no Origin) may open one, never another site's page.
      if (!sameOrigin(request)) return new Response("forbidden", { status: 403 });
      return env.ENGINE.get(env.ENGINE.idFromName(TENANT)).fetch(request);
    }
    return env.ASSETS.fetch(request);
  },
};
