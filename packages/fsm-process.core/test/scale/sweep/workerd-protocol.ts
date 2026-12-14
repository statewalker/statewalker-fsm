// The workerd sweep's protocol between the Node host (workerd-point.ts) and its worker
// (workerd-worker.ts), defined once (statewalker-root#773): a point is `POST` to its object
// kind's URL with the shape, answered by the point's result line (scale-report.ts); the build's
// BUNDLER service answers a bundle, or a failure with its message.
import {
  decodePointResult,
  encodePointResult,
  type PointResult,
} from "../../../src/conformance/index.ts";
import type { ScaleShape } from "../../../src/core/index.ts";

/** The Durable Object a point runs in: as `EngineObject` (a tenant's runs) or `RunObject`. */
export type WorkerdObject = "engine" | "run";

const OBJECTS: readonly WorkerdObject[] = ["engine", "run"];

/** The object kind a point's host names (`PointArgs.host`); the engine object by default. */
export function workerdObjectOf(host: string | undefined): WorkerdObject {
  const object = OBJECTS.find((o) => o === (host ?? "engine"));
  if (!object) throw new Error(`no workerd object "${host}" (${OBJECTS})`);
  return object;
}

/** The URL a point of `object` is posted to. */
export const pointUrl = (object: WorkerdObject) => `http://scale/${object}`;

/** The object kind a point's URL names; undefined for any other URL. */
export function objectOfPointUrl(url: string): WorkerdObject | undefined {
  const name = new URL(url).pathname.slice(1);
  return OBJECTS.find((o) => o === name);
}

export const encodePointRequest = (shape: Partial<ScaleShape>) => JSON.stringify(shape);
export const decodePointRequest = (body: string) => JSON.parse(body) as Partial<ScaleShape>;

export const encodePointResponse = (result: PointResult) => encodePointResult(result);
/** The point's result in a response body; a failure when it holds none. */
export function decodePointResponse(body: string): PointResult {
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
