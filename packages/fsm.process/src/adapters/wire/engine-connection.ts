// The one connection contract between an app and an engine (statewalker/statewalker-root#768),
// wherever the engine runs: in the page's Worker (MessagePorts, message-ports.ts) or on a host,
// Node or workerd, over one WebSocket carrying the channels of channels.ts. Every port is given at
// once; a WebSocket's channel opens behind it, and what is posted meanwhile is kept.
//
//   explorer()         the explorer's surfaces
//   views(run)         a run's state views (A2UI) and its file transfers, on one port
//   debugger(target)   a debugger of a run or a process definition; closing the port ends it
import { type MessageTarget, multiplexPort } from "@statewalker/webrun-rpc";
import type { DebuggerTarget } from "../../debug/index.ts";
import {
  buffered,
  type Channel,
  type ChannelRoute,
  channelMeta,
  channelName,
  jsonCodec,
} from "./channels.ts";
import { type EngineLocation, runSocketUrl } from "./engine-file.ts";
import {
  connectDebugger,
  connectExplorer,
  connectViews,
  type MessageSink,
} from "./message-ports.ts";

type Listener = (event: { data: unknown }) => void;

/** A port of an engine connection: A2UI frames, and webrun-rpc's messages on a views port. */
export type EnginePort = MessageTarget & {
  postMessage(data: unknown): void;
  start?(): void;
  /** Closes the port, and what it was opened for on the engine's side. */
  close(): void;
  /** Aborts once the port is closed, by either side (a refused channel at once). */
  readonly closeSignal: AbortSignal;
};

export type EngineConnection = {
  explorer(): EnginePort;
  views(run: string): EnginePort;
  debugger(target: DebuggerTarget): EnginePort;
  /** Closes every port and the connection. */
  close(): void;
};

/** A MessagePort as an engine port: `close` also runs `end` (the engine side's close). */
function messagePort(port: MessagePort, end?: () => void): EnginePort {
  const closed = new AbortController();
  const view = port as unknown as EnginePort;
  const close = port.close.bind(port);
  Object.defineProperty(view, "closeSignal", { value: closed.signal });
  view.close = () => {
    if (closed.signal.aborted) return;
    closed.abort(new Error("closed"));
    end?.();
    close();
  };
  return view;
}

/** The engine in the page's Worker (or anything served by serveExplorer/serveViews/serveDebugger). */
export function workerConnection(worker: MessageSink & { terminate?(): void }): EngineConnection {
  const open = new Set<EnginePort>();
  const track = (port: EnginePort) => {
    open.add(port);
    port.closeSignal.addEventListener("abort", () => open.delete(port));
    return port;
  };
  return {
    explorer: () => track(messagePort(connectExplorer(worker))),
    views: (run) => track(messagePort(connectViews(worker, run))),
    debugger(target) {
      const connection = connectDebugger(worker, target);
      return track(messagePort(connection.port, () => connection.close()));
    },
    close() {
      for (const port of [...open]) port.close();
    },
  };
}

/** What the connection needs of a WebSocket: the browser's (and Node's, and workerd's) class. */
export type BrowserWebSocketLike = {
  readonly readyState: number;
  send(data: string): void;
  close(): void;
  addEventListener(type: "open" | "close" | "error", listener: () => void): void;
  addEventListener(type: "message", listener: (event: { data: unknown }) => void): void;
};

/** Text frames over a browser WebSocket, kept until it opens. */
function socketTransport(socket: BrowserWebSocketLike) {
  const listeners = new Set<Listener>();
  const closed = new AbortController();
  const waiting: string[] = [];
  socket.addEventListener("open", () => {
    for (const text of waiting.splice(0)) socket.send(text);
  });
  socket.addEventListener("message", (event) => {
    if (typeof event.data !== "string") return;
    for (const listener of [...listeners]) listener({ data: event.data });
  });
  const end = () => closed.abort(new Error("the WebSocket closed"));
  socket.addEventListener("close", end);
  socket.addEventListener("error", end);
  return {
    postMessage(data: string) {
      if (closed.signal.aborted) return;
      if (socket.readyState === 1) socket.send(data);
      else waiting.push(data);
    },
    addEventListener(_type: string, listener: Listener) {
      listeners.add(listener);
    },
    removeEventListener(_type: string, listener: Listener) {
      listeners.delete(listener);
    },
    closeSignal: closed.signal,
    close() {
      // Once: the multiplexer's close and the connection's both close the transport.
      if (closed.signal.aborted) return;
      end();
      socket.close();
    },
  };
}

/** A port given now over a channel still opening: posts and listeners wait for it. */
function pendingPort(opening: Promise<Channel>): EnginePort {
  const closed = new AbortController();
  const queue: unknown[] = [];
  const listeners = new Set<Listener>();
  let channel: Channel | undefined;
  opening.then(
    (opened) => {
      if (closed.signal.aborted) {
        opened.close?.();
        return;
      }
      channel = opened;
      opened.closeSignal?.addEventListener("abort", () => port.close());
      for (const listener of listeners) opened.addEventListener("message", listener as never);
      for (const data of queue.splice(0)) opened.postMessage(data);
    },
    () => port.close(),
  );
  const port: EnginePort = {
    postMessage(data) {
      if (closed.signal.aborted) return;
      if (channel) channel.postMessage(data);
      else queue.push(data);
    },
    addEventListener(_type: string, listener: Listener) {
      listeners.add(listener);
      channel?.addEventListener("message", listener as never);
    },
    removeEventListener(_type: string, listener: Listener) {
      listeners.delete(listener);
      channel?.removeEventListener("message", listener as never);
    },
    start() {},
    close() {
      if (closed.signal.aborted) return;
      closed.abort(new Error("closed"));
      channel?.close?.();
    },
    closeSignal: closed.signal,
  } as EnginePort;
  return port;
}

/** One WebSocket carrying channels: opens a channel's port at once. */
function socketChannels(url: string, socket: (url: string) => BrowserWebSocketLike) {
  const transport = socketTransport(socket(url));
  const mux = multiplexPort(transport as never, {
    codec: jsonCodec,
    side: "initiator",
    signal: transport.closeSignal,
  });
  return {
    open: (route: ChannelRoute) =>
      pendingPort(mux.openPort(channelMeta(channelName(route))).then(buffered)),
    closeSignal: transport.closeSignal,
    close() {
      void mux.close();
      transport.close();
    },
  };
}

/**
 * An engine on a host, over one WebSocket at `url` (`socket` makes it; the global class by
 * default). With `runs` (a host of one object per run, statewalker/statewalker-root#770), a run's
 * views and its debugger go over the run's own WebSocket (`runs` with the run's id for `{run}`),
 * one per run, opened with its first port and closed with its last.
 */
export function webSocketConnection(
  url: string,
  socket: (url: string) => BrowserWebSocketLike = (u) => new WebSocket(u),
  runs?: string,
): EngineConnection {
  const engine = socketChannels(url, socket);
  /** Each run's socket, with its ports open: it closes with the last of them. */
  const perRun = new Map<
    string,
    { channels: ReturnType<typeof socketChannels>; ports: number; closing?: boolean }
  >();
  /** A port of `run`'s own socket (one per run, opened with its first port). */
  const onRun = (run: string, route: ChannelRoute): EnginePort => {
    let entry = perRun.get(run);
    if (!entry) {
      const opened = {
        channels: socketChannels(runSocketUrl(runs as string, run), socket),
        ports: 0,
      };
      perRun.set(run, opened);
      // A closed one is made again by the run's next port.
      opened.channels.closeSignal.addEventListener("abort", () => {
        if (perRun.get(run) === opened) perRun.delete(run);
      });
      entry = opened;
    }
    const held = entry;
    held.ports++;
    const port = held.channels.open(route);
    port.closeSignal.addEventListener("abort", () => {
      // Once: the socket's own close aborts the ports still open, which come here again.
      if (--held.ports > 0 || held.closing) return;
      held.closing = true;
      if (perRun.get(run) === held) perRun.delete(run);
      held.channels.close();
    });
    return port;
  };
  const ofRun = (run: string, route: ChannelRoute) =>
    runs === undefined ? engine.open(route) : onRun(run, route);
  return {
    explorer: () => engine.open({ type: "explorer" }),
    views: (run) => ofRun(run, { type: "a2ui", run }),
    debugger: (target) =>
      "run" in target
        ? ofRun(target.run, { type: "debugger", target })
        : engine.open({ type: "debugger", target }),
    close() {
      engine.close();
      for (const { channels } of perRun.values()) channels.close();
      perRun.clear();
    },
  };
}

/** The connection to the engine `locateEngine` found; `worker` makes the page's own engine. */
export function connectEngine(
  location: EngineLocation,
  worker: () => MessageSink & { terminate?(): void },
): EngineConnection {
  return location.kind === "websocket"
    ? webSocketConnection(location.url, undefined, location.runs)
    : workerConnection(worker());
}
