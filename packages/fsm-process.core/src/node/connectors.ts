// The stdio and WebSocket connectors of a Node host. One transport (a child's stdin and stdout,
// or one WebSocket) carries the channels of adapters/wire's channels.ts: `a2ui:<run>` (with the
// run's file transfers when the host gives `files`), `api`, `explorer` and `debugger:…`, each
// refused unless the host serves it.
//
// Frames are text: newline-delimited JSON on stdio, text messages on a WebSocket.
import type { Readable, Writable } from "node:stream";
import { StringDecoder } from "node:string_decoder";
import { type MessageTarget, multiplexPort } from "@statewalker/webrun-rpc";
import {
  buffered,
  type Channel,
  channelMeta,
  encodeEnvelope,
  type FileService,
  jsonCodec,
  type PortEnvelope,
  serveChannels,
  serveViewsChannel,
} from "../adapters/wire/index.ts";
import type { Actor } from "../core/index.ts";
import type { DebuggerViews } from "../debug/index.ts";
import type { StateViews } from "../hitl/index.ts";

export type { Channel };

type Listener = (event: { data: unknown }) => void;

/** A text transport: what a connector carries its channels over. */
export type Transport = MessageTarget & {
  postMessage(data: string): void;
  readonly closeSignal: AbortSignal;
  close(reason?: unknown): void;
};

function textTransport(send: (text: string) => void, end: () => void) {
  const listeners = new Set<Listener>();
  const closed = new AbortController();
  const transport: Transport = {
    postMessage(data: unknown) {
      if (closed.signal.aborted) throw new Error("the transport is closed");
      send(typeof data === "string" ? data : encodeEnvelope(data as PortEnvelope));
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

/** What the `explorer` channel is served by: the explorer (`createExplorer`). */
export type ExplorerServer = { connect(actor: Actor, port: Channel): () => void };

export type ServeConnectionOptions = {
  views: StateViews;
  /** Who the connection's peer is, as the host identified it (the transport authenticates). */
  actor: Actor;
  /** Serves the engine API on the `api` channel; without it, the channel is refused. */
  api?: (port: Channel) => void;
  /** Serves the run's file transfers on each `a2ui:<run>` channel. */
  files?: FileService;
  /** Serves the explorer's surfaces on the `explorer` channel; without it, refused. */
  explorer?: ExplorerServer;
  /** Serves a debugger on each `debugger:…` channel; without it, refused. */
  debugger?: DebuggerViews;
};

/**
 * Serves a transport: each channel the peer opens is connected to what it names. Returns the
 * function that closes the connection and every channel.
 */
export function serveConnection(
  transport: Transport,
  options: ServeConnectionOptions,
): () => Promise<void> {
  const { actor } = options;
  const mux = multiplexPort(transport, {
    codec: jsonCodec,
    side: "responder",
    signal: transport.closeSignal,
    onPort: serveChannels((channel, route) => {
      switch (route.type) {
        case "a2ui":
          serveViewsChannel(options.views, route.run, actor, channel, { files: options.files });
          return true;
        case "api":
          if (!options.api) return false;
          options.api(channel);
          return true;
        case "explorer": {
          if (!options.explorer) return false;
          const stop = options.explorer.connect(actor, channel);
          channel.closeSignal?.addEventListener("abort", stop);
          return true;
        }
        case "debugger": {
          const views = options.debugger;
          if (!views) return false;
          views.connect(route.target, actor, channel).then(
            (stop) => {
              if (channel.closeSignal?.aborted) stop();
              else channel.closeSignal?.addEventListener("abort", stop);
            },
            () => channel.close?.(),
          );
          return true;
        }
      }
    }),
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
      return buffered(await mux.openPort(channelMeta(ch)));
    },
    close: () => mux.close(),
  };
}
