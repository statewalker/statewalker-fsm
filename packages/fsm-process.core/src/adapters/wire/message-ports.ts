import type { Actor, StateViews } from "../../hitl/index.ts";

/** The message that hands a views port to the engine's side: the port travels in `ports[0]`. */
export type ViewsRequest = { "fsm-process": "views"; run: string };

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

/**
 * The engine's side of the browser setup (in its page Worker): connects every views port the page
 * sends ({@link connectViews}) to the run's views, as `actor` (the host's user: the page is the
 * same person). Returns a stop that ends the listening and closes the connections.
 */
export function serveViews(source: MessageSource, views: StateViews, actor: Actor): () => void {
  const connections = new Set<Promise<() => void>>();
  const listener = (event: MessageEvent) => {
    if (!isViewsRequest(event.data)) return;
    const port = event.ports[0];
    if (!port) return;
    const connected = views.connect(event.data.run, actor, port).catch(() => {
      port.close();
      return () => {};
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
