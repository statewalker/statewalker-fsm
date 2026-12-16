import type { DebuggerTarget, DebuggerViews } from "../../debug/index.ts";
import type { Explorer } from "../../explorer/index.ts";
import type { Actor, StateViews } from "../../hitl/index.ts";
import { type FileService, readOnlyFiles, serveFileTransfers } from "./file-transfers.ts";

/** The message that hands a views port to the engine's side: the port travels in `ports[0]`. */
export type ViewsRequest = { "fsm-process": "views"; run: string };

/** The message that hands an explorer port to the engine's side (`ports[0]`). */
export type ExplorerRequest = { "fsm-process": "explorer" };

/**
 * The message that hands a debugger port to the engine's side (`ports[0]`), with its target and
 * the id a later {@link DebuggerCloseRequest} names it by.
 */
export type DebuggerRequest = { "fsm-process": "debugger"; target: DebuggerTarget; id: string };

/** The message that ends the debugger connection of that id (its session detached if it was the
 * last connection that attached it). */
export type DebuggerCloseRequest = { "fsm-process": "debugger-close"; id: string };

/** A debugger connection of the page: its port, and the close that ends it on both sides. */
export type DebuggerConnection = { port: MessagePort; close(): void };

/** Where the engine's side hears requests: a Worker's global scope, a MessagePort. */
export type MessageSource = {
  addEventListener(type: "message", listener: (event: MessageEvent) => void): void;
  removeEventListener(type: "message", listener: (event: MessageEvent) => void): void;
};

/** What the page posts requests to: the engine's Worker, a MessagePort. */
export type MessageSink = {
  postMessage(message: unknown, transfer: Transferable[]): void;
};

const isViewsRequest = (data: unknown): data is ViewsRequest =>
  typeof data === "object" &&
  data !== null &&
  (data as ViewsRequest)["fsm-process"] === "views" &&
  typeof (data as ViewsRequest).run === "string";

const isExplorerRequest = (data: unknown): data is ExplorerRequest =>
  typeof data === "object" &&
  data !== null &&
  (data as ExplorerRequest)["fsm-process"] === "explorer";

const isDebuggerRequest = (data: unknown): data is DebuggerRequest => {
  if (typeof data !== "object" || data === null) return false;
  const { target } = data as DebuggerRequest;
  return (
    (data as DebuggerRequest)["fsm-process"] === "debugger" &&
    typeof (data as DebuggerRequest).id === "string" &&
    typeof target === "object" &&
    target !== null &&
    (typeof (target as { run?: unknown }).run === "string" ||
      typeof (target as { process?: unknown }).process === "string")
  );
};

const isDebuggerClose = (data: unknown): data is DebuggerCloseRequest =>
  typeof data === "object" &&
  data !== null &&
  (data as DebuggerCloseRequest)["fsm-process"] === "debugger-close" &&
  typeof (data as DebuggerCloseRequest).id === "string";

export type ServeViewsOptions = {
  /** Also serves the run's file transfers on each views port, once its views listen. */
  files?: FileService;
};

/**
 * The engine's side of the browser setup (in its page Worker): connects every views port the page
 * sends ({@link connectViews}) to the run's views, as `actor` (the host's user: the page is the
 * same person), with the run's file transfers on the same port when `files` is given. Returns a
 * stop that ends the listening and closes the connections.
 */
export function serveViews(
  source: MessageSource,
  views: StateViews,
  actor: Actor,
  options: ServeViewsOptions = {},
): () => void {
  const connections = new Set<Promise<() => void>>();
  const listener = (event: MessageEvent) => {
    if (!isViewsRequest(event.data)) return;
    const port = event.ports[0];
    if (!port) return;
    const { run } = event.data;
    const connected = views
      .connect(run, actor, port)
      .then((stopViews) => {
        if (!options.files) return stopViews;
        // Only once the views listen: a port started earlier would drop the client's hello.
        const stopFiles = serveFileTransfers(port, {
          files: options.files,
          actor,
          run,
          addressOf: (surface) => views.addressOf(run, surface),
        });
        return () => {
          stopFiles();
          stopViews();
        };
      })
      .catch(() => {
        // No views (the run ended, or this engine does not advance it): its files still
        // download, as the actor may read them (statewalker/statewalker-fsm#389).
        if (!options.files) {
          port.close();
          return () => {};
        }
        return serveFileTransfers(port, {
          files: readOnlyFiles(options.files),
          actor,
          run,
        });
      });
    connections.add(connected);
  };
  source.addEventListener("message", listener);
  return () => {
    source.removeEventListener("message", listener);
    for (const connected of connections) void connected.then((stop) => stop());
    connections.clear();
  };
}

/**
 * The page's side: a port onto the views of `run` served by the engine's Worker
 * ({@link serveViews}), for an A2UI client (`new ClientStub(id).connect(port)`).
 */
export function connectViews(target: MessageSink, run: string): MessagePort {
  const { port1, port2 } = new MessageChannel();
  target.postMessage({ "fsm-process": "views", run } satisfies ViewsRequest, [port2]);
  return port1;
}

/**
 * The engine's side of the explorer (in its page Worker): connects every explorer port the page
 * sends ({@link connectExplorer}) as `actor`. Returns a stop that ends the listening and the
 * connections.
 */
export function serveExplorer(source: MessageSource, explorer: Explorer, actor: Actor) {
  const stops = new Set<() => void>();
  const listener = (event: MessageEvent) => {
    if (!isExplorerRequest(event.data)) return;
    const port = event.ports[0];
    if (port) stops.add(explorer.connect(actor, port));
  };
  source.addEventListener("message", listener);
  return () => {
    source.removeEventListener("message", listener);
    for (const stop of stops) stop();
    stops.clear();
  };
}

/** The page's side: a port onto the explorer served by the engine's Worker ({@link serveExplorer}). */
export function connectExplorer(target: MessageSink): MessagePort {
  const { port1, port2 } = new MessageChannel();
  target.postMessage({ "fsm-process": "explorer" } satisfies ExplorerRequest, [port2]);
  return port1;
}

/**
 * The engine's side of the debugger (in its page Worker): connects every debugger port the page
 * sends ({@link connectDebugger}) to its target, as `actor`. A connection the views refuse closes
 * its port; a {@link DebuggerCloseRequest} ends its connection. Returns a stop that ends the
 * listening and the connections.
 */
export function serveDebugger(source: MessageSource, views: DebuggerViews, actor: Actor) {
  const connections = new Map<string, Promise<() => void>>();
  /** Closes that came before their connection's request (a buffered source replays both). */
  const closed = new Set<string>();
  const listener = (event: MessageEvent) => {
    if (isDebuggerClose(event.data)) {
      const { id } = event.data;
      const connected = connections.get(id);
      connections.delete(id);
      if (connected) void connected.then((stop) => stop());
      else closed.add(id);
      return;
    }
    if (!isDebuggerRequest(event.data)) return;
    const port = event.ports[0];
    if (!port) return;
    const { id, target } = event.data;
    if (closed.delete(id) || connections.has(id)) {
      port.close();
      return;
    }
    connections.set(
      id,
      views.connect(target, actor, port).catch(() => {
        port.close();
        return () => {};
      }),
    );
  };
  source.addEventListener("message", listener);
  return () => {
    source.removeEventListener("message", listener);
    for (const connected of connections.values()) void connected.then((stop) => stop());
    connections.clear();
  };
}

/**
 * The page's side: a port onto a debugger of `debugTarget` served by the engine's Worker
 * ({@link serveDebugger}), for an A2UI client, and the close that ends the connection there.
 */
export function connectDebugger(
  target: MessageSink,
  debugTarget: DebuggerTarget,
): DebuggerConnection {
  const { port1, port2 } = new MessageChannel();
  const id = crypto.randomUUID();
  target.postMessage(
    { "fsm-process": "debugger", target: debugTarget, id } satisfies DebuggerRequest,
    [port2],
  );
  let open = true;
  return {
    port: port1,
    close() {
      if (!open) return;
      open = false;
      target.postMessage(
        { "fsm-process": "debugger-close", id } satisfies DebuggerCloseRequest,
        [],
      );
      port1.close();
    },
  };
}
