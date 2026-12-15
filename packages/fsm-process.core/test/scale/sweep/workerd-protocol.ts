// The workerd sweep's protocol between the Node host (workerd-point.ts) and its worker
// (workerd-worker.ts), defined once (statewalker-root#773): a point runs in a Durable Object of its
// kind, named by the host. Its first request posts the shape (and the slice of an event) and
// starts the scenario; each later request, to the point's next-event URL, is the object's next
// event (statewalker-fsm#295: an object carries one slice of a run per event). Each answers that
// the event's slice is spent, or the point's result line (scale-report.ts). The build's BUNDLER
// service answers a bundle, or a failure with its message.
import {
  decodePointResult,
  encodePointResult,
  type PointResult,
} from "../../../src/conformance/index.ts";
import type { ScaleShape, Slice } from "../../../src/core/index.ts";

/** The Durable Object a point runs in: as `EngineObject` (a tenant's runs) or `RunObject`. */
export type WorkerdObject = "engine" | "run";

const OBJECTS: readonly WorkerdObject[] = ["engine", "run"];

/** The object kind a point's host names (`PointArgs.host`); the engine object by default. */
export function workerdObjectOf(host: string | undefined): WorkerdObject {
  const object = OBJECTS.find((o) => o === (host ?? "engine"));
  if (!object) throw new Error(`no workerd object "${host}" (${OBJECTS})`);
  return object;
}

/** The URL a point of `object`, in the object named `id`, starts at. */
export const pointUrl = (object: WorkerdObject, id: string) =>
  `http://scale/${object}/${encodeURIComponent(id)}`;

/** The URL of the next event of the point in the object named `id`. */
export const nextEventUrl = (object: WorkerdObject, id: string) => `${pointUrl(object, id)}/next`;

/** The point a URL names: its object's kind and name, and whether it is its next event. */
export function pointOfUrl(
  url: string,
): { object: WorkerdObject; id: string; next: boolean } | undefined {
  const [kind, id, next, ...rest] = new URL(url).pathname.slice(1).split("/");
  const object = OBJECTS.find((o) => o === kind);
  if (!object || !id || rest.length || (next !== undefined && next !== "next")) return undefined;
  return { object, id: decodeURIComponent(id), next: next === "next" };
}

/** What a point's first request carries: its shape, and the slice of one event (`SWEEP_SLICE`). */
export type PointRequest = { shape: Partial<ScaleShape>; slice?: Slice };

export const encodePointRequest = (request: PointRequest) => JSON.stringify(request);
export const decodePointRequest = (body: string) => JSON.parse(body) as PointRequest;

/** What an event of a point ended with: its slice spent (the run goes on), or the point's result. */
export type EventResponse = { spent: true } | PointResult;

const SPENT = "SLICE-SPENT";

export const encodeEventResponse = (response: EventResponse) =>
  "spent" in response ? SPENT : encodePointResult(response);

/** An event's outcome in a response body; a failure when it holds none. */
export function decodeEventResponse(body: string): EventResponse {
  if (body === SPENT) return { spent: true };
  return (
    decodePointResult(body) ?? {
      failure: { kind: "error", message: `no point result: ${body.slice(0, 200)}` },
    }
  );
}

/** The URL the worker's bundler posts its input to. */
export const BUNDLER_URL = "http://bundler/";

export const encodeBundleFailure = (message: string) => JSON.stringify({ message });
export const decodeBundleFailure = (body: string) =>
  (JSON.parse(body) as { message: string }).message;
