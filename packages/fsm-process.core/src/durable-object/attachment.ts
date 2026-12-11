// A hibernating socket's attachment: what a new object needs to take the socket over (see
// websockets.ts). A stored format: the runtime keeps it with the socket (a structured clone, at
// most 16 KiB) across the object's evictions. Read and written here, and nowhere else.
import type { HibernatableWebSocketLike } from "./types.ts";

/** The attachment layout's version: an attachment of another version is not resumed. */
export const ATTACHMENT_VERSION = 1;

/** One open channel of a socket, as its attachment keeps it. */
export type ChannelRecord = {
  /** The channel's mux id. */
  id: number;
  /** The channel's name. */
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

/** What a socket keeps when its attachment does not fit: a new object closes it. */
const UNRESUMABLE = { v: 0 };

/** The attachment of a socket just accepted as `actor`: no channel open yet. */
export const newAttachment = (actor: unknown): ConnectionAttachment => ({
  v: ATTACHMENT_VERSION,
  actor,
  channels: [],
});

/** The value the runtime keeps for `attachment`. */
export const encodeAttachment = (attachment: ConnectionAttachment): unknown => ({
  v: ATTACHMENT_VERSION,
  actor: attachment.actor,
  channels: attachment.channels.map((c) => ({ ...c, ...(c.shown ? { shown: [...c.shown] } : {}) })),
});

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const isChannelRecord = (value: unknown): value is ChannelRecord =>
  isObject(value) &&
  typeof value.id === "number" &&
  typeof value.ch === "string" &&
  (value.clientId === undefined || typeof value.clientId === "string") &&
  (value.shown === undefined ||
    (Array.isArray(value.shown) && value.shown.every((s) => typeof s === "string")));

/** The attachment a kept value holds; undefined when it is of another version or is none. */
export function decodeAttachment(value: unknown): ConnectionAttachment | undefined {
  if (!isObject(value) || value.v !== ATTACHMENT_VERSION) return undefined;
  if (!Array.isArray(value.channels) || !value.channels.every(isChannelRecord)) return undefined;
  return { v: ATTACHMENT_VERSION, actor: value.actor, channels: value.channels };
}

type AttachmentSocket = Pick<
  HibernatableWebSocketLike,
  "serializeAttachment" | "deserializeAttachment"
>;

/** Keeps `attachment` with the socket; one too large to keep is kept as unresumable. */
export function writeAttachment(ws: AttachmentSocket, attachment: ConnectionAttachment): void {
  try {
    ws.serializeAttachment(encodeAttachment(attachment));
  } catch {
    // Too large to keep: a new object cannot resume it, and closes it (the client reconnects).
    try {
      ws.serializeAttachment(UNRESUMABLE);
    } catch {
      // Nothing to keep.
    }
  }
}

/** The attachment the socket keeps; undefined when it cannot be read or resumed. */
export function readAttachment(ws: AttachmentSocket): ConnectionAttachment | undefined {
  try {
    return decodeAttachment(ws.deserializeAttachment());
  } catch {
    return undefined;
  }
}
