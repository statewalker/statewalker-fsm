// The Node engine server (statewalker/statewalker-root#768): one HTTP server for an app (the
// explorer's or the debugger's build) over a Node host. It serves the app's files, the engine
// file (adapters/wire's engine-file.ts) telling the page its engine is here, and on `/connect` a
// WebSocket per page carrying the engine's channels (`serveConnection`): the explorer, a debugger
// per target, each run's views with its file transfers, and the engine API.
//
// The WebSocket server is the caller's (`ws`'s `WebSocketServer({ noServer: true })` is one): the
// engine depends on no WebSocket library.
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { createServer, type IncomingMessage, type Server } from "node:http";
import { extname, resolve, sep } from "node:path";
import type { Duplex } from "node:stream";
import { ENGINE_FILE, encodeEngineFile, serveEngineApi } from "../adapters/wire/index.ts";
import type { Actor } from "../core/index.ts";
import { createDebuggerViews, type DebuggerViewsOptions } from "../debug/index.ts";
import { createExplorer } from "../explorer/index.ts";
import { serveConnection, type WebSocketLike, webSocketTransport } from "./connectors.ts";
import type { NodeHost } from "./host.ts";

/** What the server needs of a WebSocket server: `ws`'s, made with `{ noServer: true }`. */
export type WebSocketServerLike = {
  handleUpgrade(
    request: IncomingMessage,
    socket: Duplex,
    head: Buffer,
    done: (socket: WebSocketLike) => void,
  ): void;
};

export type EngineServerOptions = {
  host: NodeHost;
  /** The folder of the app's build: its files are served as they are. */
  app?: string;
  /** The port (0 picks a free one); `127.0.0.1` unless `hostname` says otherwise. */
  port?: number;
  hostname?: string;
  webSockets: WebSocketServerLike;
  /**
   * Who a page is, as the server authenticated its request; the host's actor by default (a local
   * single-user server). Undefined refuses the WebSocket.
   */
  actorOf?(request: IncomingMessage): Actor | undefined;
  /** The debugger's options (`maxTracks`, `groupPage`). */
  debugger?: DebuggerViewsOptions;
  /**
   * Further host names (with their port, `name:port`) a page may reach the server by, as a
   * proxy in front of it forwards them. By default only the address it listens on, `localhost`
   * and `127.0.0.1` at its port: a request naming another host is refused (DNS rebinding), and so
   * is a WebSocket whose `Origin` (sent by every browser) is not one of them (another site's page
   * in the same browser).
   */
  hosts?: string[];
};

export type EngineServer = {
  /** The app's address, ending in `/`. */
  readonly url: string;
  readonly server: Server;
  close(): Promise<void>;
};

/** The WebSocket's path, beside the page; the engine file names it relatively. */
const CONNECT = "connect";

const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".map": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".wasm": "application/wasm",
};

/** The app's file a request names; undefined outside the app's folder. */
function fileOf(app: string, url: string): string | undefined {
  let path: string;
  try {
    path = decodeURIComponent(new URL(url, "http://x").pathname);
  } catch {
    return undefined;
  }
  const file = resolve(app, `.${path.endsWith("/") ? `${path}index.html` : path}`);
  return file === app || file.startsWith(`${app}${sep}`) ? file : undefined;
}

export async function serveEngine(options: EngineServerOptions): Promise<EngineServer> {
  const { host } = options;
  const app = options.app ? resolve(options.app) : undefined;
  const explorer = createExplorer({ api: host.api, engine: host.engine });
  const debuggerViews = createDebuggerViews(host.api, options.debugger);
  const files = {
    openFile: host.history.openFile,
    openArchive: host.history.openArchive,
    uploadFile: host.engine.uploadFile,
  };
  const connections = new Set<() => Promise<void>>();

  /** The names, with their port, a page may reach this server by; set once it listens. */
  const hosts = new Set<string>();
  /** A request to one of them, from no page or from a page of one of them. */
  const allowed = (request: IncomingMessage, websocket: boolean) => {
    if (!hosts.has(request.headers.host ?? "")) return false;
    const origin = request.headers.origin;
    if (origin === undefined) return true;
    if (!websocket) return true;
    try {
      const url = new URL(origin);
      return (url.protocol === "http:" || url.protocol === "https:") && hosts.has(url.host);
    } catch {
      return false;
    }
  };

  const server = createServer((request, response) => {
    if (!allowed(request, false)) {
      response.writeHead(421);
      response.end();
      return;
    }
    const path = new URL(request.url ?? "/", "http://x").pathname;
    if (path === `/${ENGINE_FILE}`) {
      response.writeHead(200, { "content-type": TYPES[".json"], "cache-control": "no-store" });
      response.end(encodeEngineFile({ connect: CONNECT }));
      return;
    }
    const file = app ? fileOf(app, request.url ?? "/") : undefined;
    const notFound = () => {
      response.writeHead(404);
      response.end();
    };
    if (!file) return notFound();
    stat(file).then(
      (info) => {
        if (!info.isFile()) return notFound();
        const type = TYPES[extname(file)] ?? "application/octet-stream";
        response.writeHead(200, { "content-type": type, "content-length": info.size });
        createReadStream(file).pipe(response);
      },
      () => notFound(),
    );
  });

  server.on("upgrade", (request, socket, head) => {
    const path = new URL(request.url ?? "/", "http://x").pathname;
    const actor = options.actorOf ? options.actorOf(request) : host.actor;
    if (path !== `/${CONNECT}` || !actor || !allowed(request, true)) {
      socket.destroy();
      return;
    }
    options.webSockets.handleUpgrade(request, socket, head, (ws) => {
      const close = serveConnection(webSocketTransport(ws), {
        views: host.views,
        actor,
        files,
        explorer,
        debugger: debuggerViews,
        api: (port) => serveEngineApi(port, host.api, actor),
      });
      connections.add(close);
      ws.on("close", () => connections.delete(close));
    });
  });

  await new Promise<void>((done) =>
    server.listen(options.port ?? 0, options.hostname ?? "127.0.0.1", done),
  );
  const address = server.address();
  const port = typeof address === "object" && address ? address.port : options.port;
  const name = options.hostname ?? "127.0.0.1";
  const named = (host: string) => `${host.includes(":") ? `[${host}]` : host}:${port}`;
  for (const host of [name, "localhost", "127.0.0.1"]) hosts.add(named(host));
  for (const host of options.hosts ?? []) hosts.add(host);
  return {
    url: `http://${named(name)}/`,
    server,
    async close() {
      await Promise.all([...connections].map((close) => close()));
      connections.clear();
      server.closeAllConnections();
      await new Promise<void>((done) => server.close(() => done()));
      await explorer.close();
    },
  };
}
