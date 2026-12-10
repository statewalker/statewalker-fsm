// Connections over hibernating WebSockets. A socket carries channels through webrun-rpc's port
// multiplexer, as the Node connectors do (`a2ui:<run>` for the A2UI profile, `api` for the engine
// API; text frames of JSON envelopes). An idle object may be evicted while its sockets stay open:
// its memory (the mux, the A2UI connections) is gone, and the next event creates the object again.
//
// So each socket's attachment records what a new object needs to take the connection over: the
// actor, and per open channel its mux id, its name and the client's `hello` (its clientId and the
// surfaces it holds, kept up to date as surfaces are created and deleted). When the object is
// created again, `resume` rebuilds the mux per socket, replays the channel's `open` (the mux drops
// messages for ids it never saw opened) and the `hello`, so the A2UI server resumes the client:
// it re-sends the surfaces the client holds as they are now. The client sees no close.
//
// A socket whose attachment cannot be read (or would not fit the runtime's 16 KiB) is closed with
// 1012 (service restart) when the object is created again: its client reconnects, sending `hello`
// with its known surfaces, the profile's own resume path.
import type { Port } from "@statewalker/shared-views";
import {
  getPortCloseSignal,
  type MessageTarget,
  multiplexPort,
  type PortCodec,
} from "@statewalker/webrun-rpc";
import type { HibernatableWebSocketLike } from "./types.ts";

/** The attachment layout's version: an attachment of another version is not resumed. */
export const ATTACHMENT_VERSION = 1;

/** One open channel of a socket, as its attachment keeps it. */
type ChannelRecord = {
  id: number;
  ch: string;
  /** The A2UI client's id and the surfaces it holds (A2UI channels, once it said hello). */
  clientId?: string;
  shown?: string[];
};

/** What a socket's attachment holds. */
export type ConnectionAttachment = {
  v: number;
  /** The actor the host authenticated the socket as (opaque to this module). */
  actor: unknown;
  channels: ChannelRecord[];
};

/** A channel of a connection: a port, closed when it or its socket closes. */
export type Channel = Port & MessageTarget & { readonly closeSignal?: AbortSignal };

type Listener = (event: { data: unknown }) => void;

/** Serves a channel the peer opened; false refuses it (the peer sees it closed). */
export type ChannelHandler = (channel: Channel, name: string, actor: unknown) => boolean;

/** Envelopes as JSON text on the socket. */
const jsonCodec = {
  post(port: { postMessage(data: string): void }, envelope: unknown) {
    port.postMessage(JSON.stringify(envelope));
  },
  read(event: { data: unknown }) {
    if (typeof event.data !== "string") return undefined;
    try {
      return JSON.parse(event.data);
    } catch {
      return undefined;
    }
  },
} as unknown as PortCodec;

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
  Object.defineProperty(channel, "closeSignal", { value: getPortCloseSignal(port) });
  return channel;
}

const parse = (data: unknown): Record<string, unknown> | undefined => {
  if (typeof data === "object" && data !== null) return data as Record<string, unknown>;
  if (typeof data !== "string") return undefined;
  try {
    const value = JSON.parse(data);
    return typeof value === "object" && value !== null ? value : undefined;
  } catch {
    return undefined;
  }
};

/** A live connection: what the object holds in memory for one socket. */
type Live = { deliver(text: string): void; close(): void };

/** The connections of one object's hibernating WebSockets. */
export type HibernatingConnections = {
  /** Serves a socket the object just accepted (`ctx.acceptWebSocket`), as `actor`. */
  accept(ws: HibernatableWebSocketLike, actor: unknown): void;
  /**
   * Takes over the sockets that outlived the object (`ctx.getWebSockets()`): call once the
   * object is ready to serve, before it handles any event.
   */
  resume(sockets: HibernatableWebSocketLike[]): void;
  /** The object's `webSocketMessage`. */
  message(ws: HibernatableWebSocketLike, message: string | ArrayBuffer): void;
  /** The object's `webSocketClose` and `webSocketError`. */
  closed(ws: HibernatableWebSocketLike): void;
};

export function hibernatingConnections(serve: ChannelHandler): HibernatingConnections {
  const live = new Map<HibernatableWebSocketLike, Live>();

  const save = (ws: HibernatableWebSocketLike, attachment: ConnectionAttachment) => {
    try {
      ws.serializeAttachment(attachment);
    } catch {
      // Too large to keep: a new object cannot resume it, and closes it (the client reconnects).
      try {
        ws.serializeAttachment({ v: 0 });
      } catch {
        // Nothing to keep.
      }
    }
  };

  const start = (ws: HibernatableWebSocketLike, attachment: ConnectionAttachment): Live => {
    const listeners = new Set<Listener>();
    const closed = new AbortController();
    /** The mux id of the channel being opened: onPort runs while its `open` is delivered. */
    let opening = -1;
    const record = (id: number) => attachment.channels.find((c) => c.id === id);
    const transport = {
      postMessage(data: string) {
        ws.send(data);
      },
      addEventListener(_type: string, listener: Listener) {
        listeners.add(listener);
      },
      removeEventListener(_type: string, listener: Listener) {
        listeners.delete(listener);
      },
    };
    multiplexPort(transport as never, {
      codec: jsonCodec,
      side: "responder",
      signal: closed.signal,
      onPort(port, meta) {
        const ch = (meta as { ch?: unknown } | undefined)?.ch;
        if (typeof ch !== "string") return false;
        return serve(watch(buffered(port), opening), ch, attachment.actor);
      },
    });
    /** Keeps the attachment's view of an A2UI channel: the client's hello, the surfaces shown. */
    const watch = (channel: Channel, id: number): Channel => {
      const out = Object.create(channel) as Channel;
      out.postMessage = (data: unknown) => {
        const frame = parse(data);
        const rec = record(id);
        if (rec && frame) {
          const created = (frame.createSurface as { surfaceId?: string } | undefined)?.surfaceId;
          const deleted = (frame.deleteSurface as { surfaceId?: string } | undefined)?.surfaceId;
          if (created && rec.shown && !rec.shown.includes(created)) {
            rec.shown.push(created);
            save(ws, attachment);
          } else if (deleted && rec.shown?.includes(deleted)) {
            rec.shown = rec.shown.filter((s) => s !== deleted);
            save(ws, attachment);
          }
        }
        channel.postMessage(data);
      };
      out.addEventListener = ((type: string, listener: Listener) => {
        channel.addEventListener(
          type as "message",
          ((event: { data: unknown }) => {
            const hello = parse(event.data)?.hello as
              | { clientId?: unknown; knownSurfaces?: unknown }
              | undefined;
            const rec = record(id);
            if (rec && hello && typeof hello.clientId === "string") {
              rec.clientId = hello.clientId;
              rec.shown = Array.isArray(hello.knownSurfaces)
                ? hello.knownSurfaces.filter((s): s is string => typeof s === "string")
                : [];
              save(ws, attachment);
            }
            listener(event);
          }) as never,
        );
      }) as Channel["addEventListener"];
      return out;
    };
    const connection: Live = {
      deliver(text) {
        const envelope = parse(text) as { type?: string; id?: number; meta?: { ch?: string } };
        if (envelope?.type === "open" && typeof envelope.id === "number") {
          opening = envelope.id;
          if (!record(envelope.id) && typeof envelope.meta?.ch === "string") {
            attachment.channels.push({ id: envelope.id, ch: envelope.meta.ch });
            save(ws, attachment);
          }
        } else if (envelope?.type === "close" && typeof envelope.id === "number") {
          attachment.channels = attachment.channels.filter((c) => c.id !== envelope.id);
          save(ws, attachment);
        }
        for (const listener of [...listeners]) listener({ data: text });
      },
      close() {
        closed.abort(new Error("the WebSocket closed"));
      },
    };
    live.set(ws, connection);
    return {
      ...connection,
      /** Replays a resumed channel's open and hello; what they produce for the peer is sent. */
      replay: (rec: ChannelRecord) => {
        connection.deliver(JSON.stringify({ type: "open", id: rec.id, meta: { ch: rec.ch } }));
        if (rec.clientId !== undefined) {
          const hello = { hello: { clientId: rec.clientId, knownSurfaces: rec.shown ?? [] } };
          connection.deliver(
            JSON.stringify({ type: "message", id: rec.id, payload: JSON.stringify(hello) }),
          );
        }
      },
    } as Live & { replay(rec: ChannelRecord): void };
  };

  return {
    accept(ws, actor) {
      const attachment: ConnectionAttachment = { v: ATTACHMENT_VERSION, actor, channels: [] };
      save(ws, attachment);
      start(ws, attachment);
    },
    resume(sockets) {
      for (const ws of sockets) {
        if (live.has(ws)) continue;
        let attachment: ConnectionAttachment | undefined;
        try {
          attachment = ws.deserializeAttachment() as ConnectionAttachment | undefined;
        } catch {
          attachment = undefined;
        }
        if (
          !attachment ||
          attachment.v !== ATTACHMENT_VERSION ||
          !Array.isArray(attachment.channels)
        ) {
          try {
            ws.close(1012, "the server restarted: reconnect");
          } catch {
            // Already closing.
          }
          continue;
        }
        const records = attachment.channels;
        attachment.channels = [];
        const connection = start(ws, attachment) as Live & { replay(rec: ChannelRecord): void };
        for (const rec of records) connection.replay(rec);
      }
    },
    message(ws, message) {
      const connection = live.get(ws);
      if (!connection) return;
      if (typeof message === "string") connection.deliver(message);
    },
    closed(ws) {
      live.get(ws)?.close();
      live.delete(ws);
    },
  };
}
