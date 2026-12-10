// The channels of a connection, shared by the Node connectors (stdio, WebSocket) and the Durable
// Object's hibernating WebSockets. One text transport carries channels through webrun-rpc's port
// multiplexer, envelopes as JSON text, each channel opened with its name as meta (`{ ch }`):
//
//   a2ui:<run>    an A2UI profile connection to a run's state views, as the connection's actor
//   api           the engine API
//
// A channel the server does not serve is refused: the peer sees it closed at once.
import {
  getPortCloseSignal,
  type MessageTarget,
  type PortCodec,
  type PortMuxOptions,
} from "@statewalker/webrun-rpc";
import type { Actor } from "../../core/index.ts";
import type { StateViews } from "../../hitl/index.ts";

type Port = Parameters<StateViews["connect"]>[2];

/** A channel: a port of the connection, closed when it or its transport closes. */
export type Channel = Port & MessageTarget & { readonly closeSignal?: AbortSignal };

/** What a channel's name asks for. */
export type ChannelRoute = { type: "a2ui"; run: string } | { type: "api" };

const A2UI = "a2ui:";

/** The name a channel is opened with. */
export function channelName(route: ChannelRoute): string {
  return route.type === "a2ui" ? `${A2UI}${route.run}` : "api";
}

/** What a channel name asks for; undefined for a name no server serves. */
export function parseChannel(name: unknown): ChannelRoute | undefined {
  if (name === "api") return { type: "api" };
  if (typeof name === "string" && name.startsWith(A2UI) && name.length > A2UI.length) {
    return { type: "a2ui", run: name.slice(A2UI.length) };
  }
  return undefined;
}

/** The meta a channel is opened with: its name. */
export function channelMeta(name: string): { ch: string } {
  return { ch: name };
}

/** The name in a channel's open meta; undefined when it carries none. */
export function channelNameOf(meta: unknown): string | undefined {
  const ch = (meta as { ch?: unknown } | null | undefined)?.ch;
  return typeof ch === "string" ? ch : undefined;
}

/** Envelopes as JSON text on the transport; a frame that is not JSON text reads as nothing. */
export const jsonCodec = {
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

type Listener = (event: { data: unknown }) => void;

/** Holds a channel's frames until its first listener, so none is lost while it is being set up. */
export function buffered(port: MessageTarget): Channel {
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

/** Serves a channel the peer opened; false refuses it. */
export type ChannelServer = (channel: Channel, route: ChannelRoute) => boolean;

/**
 * The multiplexer's `onPort` of a server: each port the peer opens is buffered and handed to
 * `serve` with what its name asks for. A name no server serves is refused.
 */
export function serveChannels(serve: ChannelServer): NonNullable<PortMuxOptions["onPort"]> {
  return (port, meta) => {
    const route = parseChannel(channelNameOf(meta));
    return route ? serve(buffered(port), route) : false;
  };
}

/** Connects an A2UI channel to a run's state views, as `actor`; refused views close it. */
export function serveViewsChannel(
  views: StateViews,
  run: string,
  actor: Actor,
  channel: Channel,
): void {
  views.connect(run, actor, channel).then(
    (disconnect) => channel.closeSignal?.addEventListener("abort", disconnect),
    () => channel.close?.(),
  );
}
