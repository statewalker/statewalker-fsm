// Connections over hibernating WebSockets. A socket carries the channels of adapters/wire's
// channels.ts, as the Node connectors do (`a2ui:<run>` for the A2UI profile, `api` for the engine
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
//
// Every shape this module handles has an owner it goes through (statewalker-fsm#180): the mux
// envelopes adapters/wire's channels.ts, the A2UI frames hitl's a2ui-frames.ts, the attachment
// attachment.ts.
import { multiplexPort } from "@statewalker/webrun-rpc";
import {
  type Channel,
  type ChannelRoute,
  closedChannelOf,
  decodeEnvelope,
  encodeEnvelope,
  jsonCodec,
  messageEnvelope,
  openEnvelope,
  openedChannelOf,
  serveChannels,
} from "../adapters/wire/index.ts";
import { decodeFrame, encodeHello, helloOf, surfaceChangeOf } from "../hitl/index.ts";
import {
  type ChannelRecord,
  type ConnectionAttachment,
  newAttachment,
  readAttachment,
  writeAttachment,
} from "./attachment.ts";
import type { HibernatableWebSocketLike } from "./types.ts";

export type { Channel, ChannelRoute };

type Listener = (event: { data: unknown }) => void;

/** Serves a channel the peer opened; false refuses it (the peer sees it closed). */
export type ChannelHandler = (channel: Channel, route: ChannelRoute, actor: unknown) => boolean;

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

  const save = writeAttachment;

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
      onPort: serveChannels((channel, route) =>
        serve(watch(channel, opening), route, attachment.actor),
      ),
    });
    /** Keeps the attachment's view of an A2UI channel: the client's hello, the surfaces shown. */
    const watch = (channel: Channel, id: number): Channel => {
      const out = Object.create(channel) as Channel;
      out.postMessage = (data: unknown) => {
        const frame = decodeFrame(data);
        const rec = record(id);
        if (rec && frame) {
          const { created, deleted } = surfaceChangeOf(frame);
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
            const said = helloOf(decodeFrame(event.data));
            const rec = record(id);
            if (rec && said) {
              rec.clientId = said.clientId;
              rec.shown = said.surfaces;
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
        const envelope = decodeEnvelope(text);
        const opened = openedChannelOf(envelope);
        const closedId = closedChannelOf(envelope);
        if (opened) {
          opening = opened.id;
          if (!record(opened.id) && opened.name !== undefined) {
            attachment.channels.push({ id: opened.id, ch: opened.name });
            save(ws, attachment);
          }
        } else if (closedId !== undefined) {
          attachment.channels = attachment.channels.filter((c) => c.id !== closedId);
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
        connection.deliver(encodeEnvelope(openEnvelope(rec.id, rec.ch)));
        if (rec.clientId !== undefined) {
          const said = encodeHello(rec.clientId, rec.shown ?? []);
          connection.deliver(encodeEnvelope(messageEnvelope(rec.id, said)));
        }
      },
    } as Live & { replay(rec: ChannelRecord): void };
  };

  return {
    accept(ws, actor) {
      const attachment = newAttachment(actor);
      save(ws, attachment);
      start(ws, attachment);
    },
    resume(sockets) {
      for (const ws of sockets) {
        if (live.has(ws)) continue;
        const attachment = readAttachment(ws);
        if (!attachment) {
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
