// The A2UI frames the engine reads or writes itself, outside the view objects' server and client: a
// client's `hello` (its id and the surfaces it holds), and the surface a server frame creates or
// deletes. A port carries them as JSON text or as objects. Built and read here, and nowhere else;
// a frame's text is the view objects' (`frameText`, `parseFrameText`).
import { frameText, parseFrameText } from "@statewalker/webrun-views";

/** A frame a port carried, as an object; undefined for text that is not JSON of one. */
export function decodeFrame(data: unknown): Record<string, unknown> | undefined {
  const value = typeof data === "string" ? parseFrameText(data) : data;
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
}

/** What a client's hello says: its id and the surfaces it holds (its `knownSurfaces`). */
export type Hello = { clientId: string; surfaces: string[] };

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

/** The hello a frame is; undefined when it is none (or names no client). */
export function helloOf(frame: Record<string, unknown> | undefined): Hello | undefined {
  const hello = frame?.hello;
  if (!isObject(hello) || typeof hello.clientId !== "string") return undefined;
  const known = Array.isArray(hello.knownSurfaces) ? hello.knownSurfaces : [];
  return {
    clientId: hello.clientId,
    surfaces: known.filter((s): s is string => typeof s === "string"),
  };
}

/** A client's hello as the text a port carries. */
export const encodeHello = (clientId: string, knownSurfaces: string[]): string =>
  frameText({ hello: { clientId, knownSurfaces } });

/** The surface a server frame creates or deletes (neither for any other frame). */
export function surfaceChangeOf(frame: Record<string, unknown> | undefined): {
  created?: string;
  deleted?: string;
} {
  const id = (part: unknown) =>
    isObject(part) && typeof part.surfaceId === "string" ? part.surfaceId : undefined;
  const created = id(frame?.createSurface);
  if (created !== undefined) return { created };
  const deleted = id(frame?.deleteSurface);
  return deleted !== undefined ? { deleted } : {};
}

/**
 * A frame a port carried, with its hello naming the client `clientId` instead; any other frame
 * (or text that is none) as it was. Text stays text, an object stays an object.
 */
export function withHelloClient(data: unknown, clientId: string): unknown {
  const frame = decodeFrame(data);
  if (!frame || !isObject(frame.hello)) return data;
  const renamed = { ...frame, hello: { ...frame.hello, clientId } };
  return typeof data === "string" ? frameText(renamed) : renamed;
}
