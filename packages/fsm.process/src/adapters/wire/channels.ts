// The channels of a connection, shared by the Node connectors (stdio, WebSocket) and the Durable
// Object's hibernating WebSockets. One text transport carries channels through webrun-rpc's port
// multiplexer, envelopes as JSON text, each channel opened with its name as meta (`{ ch }`):
//
//   a2ui:<run>              an A2UI profile connection to a run's state views, as the
//                           connection's actor, with the run's file transfers on the same channel
//   api                     the engine API
//   explorer                the explorer's surfaces (createExplorer)
//   debugger:run:<run>      a debugger of a run (createDebuggerViews); closing the channel ends it
//   debugger:process:<name> a debugger of a process definition
//
// A channel the server does not serve is refused: the peer sees it closed at once.
import {
  getPortCloseSignal,
  type MessageTarget,
  type PortCodec,
  type PortEnvelope,
  type PortMuxOptions,
} from "@statewalker/webrun-rpc";
import type { Actor } from "../../core/index.ts";
import type { DebuggerTarget } from "../../debug/index.ts";
import type { StateViews } from "../../hitl/index.ts";
import { type FileService, readOnlyFiles, serveFileTransfers } from "./file-transfers.ts";

type Port = Parameters<StateViews["connect"]>[2];

/** A channel: a port of the connection, closed when it or its transport closes. */
export type Channel = Port & MessageTarget & { readonly closeSignal?: AbortSignal };

/** What a channel's name asks for. */
export type ChannelRoute =
  | { type: "a2ui"; run: string }
  | { type: "api" }
  | { type: "explorer" }
  | { type: "debugger"; target: DebuggerTarget };

const A2UI = "a2ui:";
const API = "api";
const EXPLORER = "explorer";
const DEBUG_RUN = "debugger:run:";
const DEBUG_PROCESS = "debugger:process:";

/** The name a channel is opened with. */
export function channelName(route: ChannelRoute): string {
  switch (route.type) {
    case "a2ui":
      return `${A2UI}${route.run}`;
    case "api":
      return API;
    case "explorer":
      return EXPLORER;
    case "debugger":
      return "run" in route.target
        ? `${DEBUG_RUN}${route.target.run}`
        : `${DEBUG_PROCESS}${route.target.process}`;
  }
}

/** The rest of `name` after `prefix`; undefined when it does not start so or nothing follows. */
const after = (name: string, prefix: string) =>
  name.startsWith(prefix) && name.length > prefix.length ? name.slice(prefix.length) : undefined;

/** What a channel name asks for; undefined for a name no server serves. */
export function parseChannel(name: unknown): ChannelRoute | undefined {
  if (typeof name !== "string") return undefined;
  if (name === API) return { type: "api" };
  if (name === EXPLORER) return { type: "explorer" };
  const run = after(name, A2UI);
  if (run !== undefined) return { type: "a2ui", run };
  const debugRun = after(name, DEBUG_RUN);
  if (debugRun !== undefined) return { type: "debugger", target: { run: debugRun } };
  const process = after(name, DEBUG_PROCESS);
  if (process !== undefined) return { type: "debugger", target: { process } };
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

export type { PortEnvelope };

/**
 * Bytes in an envelope's payload (the file transfer streams' chunks) as JSON text: an object whose
 * one key is this, holding the bytes in base64. JSON text has no bytes of its own.
 */
const BYTES = "$bytes";

function toBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

function fromBase64(text: string): Uint8Array {
  const binary = atob(text);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

const writeBytes = (_key: string, value: unknown) =>
  value instanceof Uint8Array ? { [BYTES]: toBase64(value) } : value;

function readBytes(_key: string, value: unknown) {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return value;
  const keys = Object.keys(value);
  const text = (value as Record<string, unknown>)[BYTES];
  return keys.length === 1 && typeof text === "string" ? fromBase64(text) : value;
}

/** A mux envelope as the JSON text the transport carries; bytes in it as base64. */
export const encodeEnvelope = (envelope: PortEnvelope): string =>
  JSON.stringify(envelope, writeBytes);

/** A transport frame's JSON value, bytes restored; undefined when it is not JSON text. */
function parseFrame(data: unknown): unknown {
  if (typeof data !== "string") return undefined;
  try {
    return JSON.parse(data, readBytes);
  } catch {
    return undefined;
  }
}

/** The mux envelope a transport frame carries; undefined when it is not JSON text of one. */
export function decodeEnvelope(data: unknown): PortEnvelope | undefined {
  const envelope = parseFrame(data) as { type?: unknown } | null | undefined;
  return typeof envelope === "object" &&
    envelope !== null &&
    !Array.isArray(envelope) &&
    typeof envelope.type === "string"
    ? (envelope as PortEnvelope)
    : undefined;
}

/** The envelope that opens the channel `name` as the mux's port `id`. */
export const openEnvelope = (id: number, name: string): PortEnvelope => ({
  type: "open",
  id,
  meta: channelMeta(name),
});

/** The envelope that carries `payload` on the mux's port `id`. */
export const messageEnvelope = (id: number, payload: unknown): PortEnvelope => ({
  type: "message",
  id,
  payload,
});

/** The channel an envelope opens: its port id and its name (undefined when it names none). */
export function openedChannelOf(
  envelope: PortEnvelope | undefined,
): { id: number; name: string | undefined } | undefined {
  if (envelope?.type !== "open" || typeof envelope.id !== "number") return undefined;
  return { id: envelope.id, name: channelNameOf(envelope.meta) };
}

/** The port id of the channel an envelope closes. */
export function closedChannelOf(envelope: PortEnvelope | undefined): number | undefined {
  return envelope?.type === "close" && typeof envelope.id === "number" ? envelope.id : undefined;
}

/** Envelopes as JSON text on the transport; a frame that is not JSON text reads as nothing. */
export const jsonCodec = {
  post(port: { postMessage(data: string): void }, envelope: PortEnvelope) {
    port.postMessage(encodeEnvelope(envelope));
  },
  read(event: { data: unknown }) {
    return parseFrame(event.data);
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

export type ServeViewsChannelOptions = {
  /**
   * Also serves the run's file transfers on the channel, once its views listen; for reading only
   * when it has none (an ended run's files).
   */
  files?: FileService;
};

/**
 * Connects an A2UI channel to a run's state views, as `actor`, with the run's file transfers on the
 * same channel when `files` is given; refused views close it.
 */
export function serveViewsChannel(
  views: StateViews,
  run: string,
  actor: Actor,
  channel: Channel,
  options: ServeViewsChannelOptions = {},
): void {
  const serveFiles = (files: FileService) => {
    // Only once the views listen (or refused): a transfer server started earlier would take
    // the hello.
    if (channel.closeSignal?.aborted) return undefined;
    return serveFileTransfers(channel, {
      files,
      actor,
      run,
      addressOf: (surface) => views.addressOf(run, surface),
    });
  };
  const whenClosed = (stop: () => void) => {
    // Closed while the views were connecting: its abort has fired already.
    if (channel.closeSignal?.aborted) stop();
    else channel.closeSignal?.addEventListener("abort", stop);
  };
  views.connect(run, actor, channel).then(
    (disconnect) => {
      const stopFiles = options.files ? serveFiles(options.files) : undefined;
      whenClosed(() => {
        stopFiles?.();
        disconnect();
      });
    },
    () => {
      // No views (the run ended, or this engine does not advance it): its files still
      // download, as the actor may read them (statewalker/statewalker-fsm#389).
      const stopFiles = options.files ? serveFiles(readOnlyFiles(options.files)) : undefined;
      if (!stopFiles) return channel.close?.();
      whenClosed(stopFiles);
    },
  );
}
