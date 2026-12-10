// The stdio and WebSocket connectors of a Node host. One transport (a child's stdin and stdout,
// or one WebSocket) carries channels through webrun-rpc's port multiplexer, each opened with its
// name as meta (`{ ch }`):
//
//   a2ui:<run>    an A2UI profile connection to a run's state views, as the connection's actor
//   api           the engine API (the host's `api` handler; refused without one)
//
// Frames are text: newline-delimited JSON on stdio, text messages on a WebSocket.
import type { Readable, Writable } from "node:stream";
import { StringDecoder } from "node:string_decoder";
import type { Port } from "@statewalker/shared-views";
import {
  getPortCloseSignal,
  type MessageTarget,
  multiplexPort,
  type PortCodec,
} from "@statewalker/webrun-rpc";
import type { Actor } from "../core/index.ts";
import type { StateViews } from "../hitl/index.ts";

type Listener = (event: { data: unknown }) => void;

/** A text transport: what a connector carries its channels over. */
export type Transport = MessageTarget & {
  postMessage(data: string): void;
  readonly closeSignal: AbortSignal;
  close(reason?: unknown): void;
};

/** A channel: a port of the connection, closed when it or its transport closes. */
export type Channel = Port & MessageTarget & { readonly closeSignal?: AbortSignal };

function textTransport(send: (text: string) => void, end: () => void) {
  const listeners = new Set<Listener>();
  const closed = new AbortController();
  const transport: Transport = {
    postMessage(data: unknown) {
      if (closed.signal.aborted) throw new Error("the transport is closed");
      send(typeof data === "string" ? data : JSON.stringify(data));
    },
    addEventListener(_type: string, listener: Listener) {
      listeners.add(listener);
    },
    removeEventListener(_type: string, listener: Listener) {
      listeners.delete(listener);
    },
    closeSignal: closed.signal,
    close(reason) {
      if (closed.signal.aborted) return;
      closed.abort(reason ?? new Error("closed"));
      end();
    },
  } as Transport;
  return {
    transport,
    deliver: (data: string) => {
      for (const listener of [...listeners]) listener({ data });
    },
    ended: (reason: unknown) => {
      if (!closed.signal.aborted) closed.abort(reason);
    },
  };
}

/**
 * Newline-delimited text frames over a readable and a writable stream (a child's stdout and
 * stdin, or the process's own stdin and stdout). Frames are JSON, so they hold no raw newline;
 * stdout carries frames only (logs go to stderr). A partial line at the end is dropped.
 */
export function stdioTransport(input: Readable, output: Writable): Transport {
  const { transport, deliver, ended } = textTransport(
    (text) => {
      output.write(`${text}\n`);
    },
    () => output.end(),
  );
  const decoder = new StringDecoder("utf8");
  let buffer = "";
  input.on("data", (chunk: Buffer | string) => {
    buffer += typeof chunk === "string" ? chunk : decoder.write(chunk);
    for (let i = buffer.indexOf("\n"); i >= 0; i = buffer.indexOf("\n")) {
      const line = buffer.slice(0, i);
      buffer = buffer.slice(i + 1);
      if (line.trim()) deliver(line);
    }
  });
  const end = () => ended(new Error("the stream ended"));
  input.on("end", end);
  input.on("close", end);
  input.on("error", (error) => ended(error));
  return transport;
}

/** What the WebSocket connector needs of a socket: the `ws` package's WebSocket is one. */
export type WebSocketLike = {
  send(data: string): void;
  close(): void;
  on(event: "message", listener: (data: unknown, isBinary: boolean) => void): unknown;
  on(event: "close", listener: () => void): unknown;
  on(event: "error", listener: (error: Error) => void): unknown;
};

/** Text messages over a WebSocket (server or client side). */
export function webSocketTransport(socket: WebSocketLike): Transport {
  const { transport, deliver, ended } = textTransport(
    (text) => socket.send(text),
    () => socket.close(),
  );
  socket.on("message", (data, isBinary) => {
    if (!isBinary) deliver(String(data));
  });
  socket.on("close", () => ended(new Error("the WebSocket closed")));
  socket.on("error", (error) => ended(error));
  return transport;
}

/** Envelopes as JSON text on the transport. */
const jsonCodec: PortCodec = {
  post(port, envelope) {
    port.postMessage(JSON.stringify(envelope));
  },
  read(event) {
    if (typeof event.data !== "string") return undefined;
    try {
      return JSON.parse(event.data);
    } catch {
      return undefined;
    }
  },
} as PortCodec;

/** Holds a channel's frames until its first listener, so none is lost while it is being set up. */
function buffered(port: MessageTarget): Channel {
  const early: Array<{ data: unknown }> = [];
  let listening = false;
  const hold: Listener = (event) => {
    if (!listening) early.push(event);
  };
  port.addEventListener("message", hold as never);
  const channel = Object.create(port) as Channel;
  channel.addEventListener = ((type: string, listener: Listener) => {
    port.addEventListener(type as "message", listener as never);
    if (!listening) {
      listening = true;
      port.removeEventListener("message", hold as never);
      for (const event of early.splice(0)) listener(event);
    }
  }) as Channel["addEventListener"];
  channel.postMessage = (data: unknown) => port.postMessage(data);
  const closeSignal = getPortCloseSignal(port);
  Object.defineProperty(channel, "closeSignal", { value: closeSignal });
  return channel;
}

export type ServeConnectionOptions = {
  views: StateViews;
  /** Who the connection's peer is, as the host identified it (the transport authenticates). */
  actor: Actor;
  /** Serves the engine API on the `api` channel; without it, the channel is refused. */
  api?: (port: Channel) => void;
};

/**
 * Serves a transport: each channel the peer opens is connected to what it names. Returns the
 * function that closes the connection and every channel.
 */
export function serveConnection(
  transport: Transport,
  options: ServeConnectionOptions,
): () => Promise<void> {
  const mux = multiplexPort(transport, {
    codec: jsonCodec,
    side: "responder",
    signal: transport.closeSignal,
    onPort(port, meta) {
      const ch = (meta as { ch?: unknown } | undefined)?.ch;
      if (typeof ch !== "string") return false;
      if (ch.startsWith("a2ui:")) {
        const channel = buffered(port);
        const run = ch.slice("a2ui:".length);
        options.views.connect(run, options.actor, channel).then(
          (disconnect) => channel.closeSignal?.addEventListener("abort", disconnect),
          () => port.close?.(),
        );
        return true;
      }
      if (ch === "api" && options.api) {
        options.api(buffered(port));
        return true;
      }
      return false;
    },
  });
  return () => mux.close();
}

/** The client end of a connection: it opens channels by name. */
export type Connection = {
  /** Opens a channel; one the server refuses is closed at once (its `closeSignal` aborts). */
  open(channel: string): Promise<Channel>;
  close(): Promise<void>;
};

export function connectChannels(transport: Transport): Connection {
  const mux = multiplexPort(transport, {
    codec: jsonCodec,
    side: "initiator",
    signal: transport.closeSignal,
  });
  return {
    async open(ch) {
      return buffered(await mux.openPort({ ch }));
    },
    close: () => mux.close(),
  };
}
