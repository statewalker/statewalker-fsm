// The messages between the browser sweep's page and its Worker (statewalker-root#773), defined
// once: the page starts a point, answers the Worker's bundle requests (the build's bundler is the
// Node sweep's esbuild, as workerd's) and its marks (the driver reads the Worker thread's CPU time
// at each), and receives the point's result.
import type { PointResult } from "../../../src/conformance/index.ts";
import type { ScaleShape } from "../../../src/core/index.ts";
import type { BundleInput } from "../../../src/definitions/index.ts";

/** Where the scenario's CPU time is read: before it starts and once it ended. */
export type Mark = "begin" | "end";

export type ToWorker =
  /** Runs `shape` on OPFS, in the folder `dir` (emptied first). */
  | { point: { shape: Partial<ScaleShape>; dir: string } }
  | { bundled: { id: number; code?: string; error?: string } }
  | { marked: Mark };

export type FromWorker =
  /** Posted once the Worker's module is loaded. */
  | { ready: true }
  | { bundle: { id: number; input: BundleInput } }
  | { mark: Mark }
  | { result: PointResult };

/** What the page does for a point's Worker: bundle, and read the CPU time at a mark. */
export type PointServices = {
  bundle(input: BundleInput): Promise<string>;
  mark(name: Mark): Promise<void>;
};

/**
 * `worker`, once its module is loaded. The caller constructs it, `new Worker(new URL(…))` written
 * out: a bundler recognizes a Worker's module only so.
 */
export function workerReady(worker: Worker): Promise<Worker> {
  return new Promise((resolve, reject) => {
    worker.onmessage = (event: MessageEvent<FromWorker>) => {
      if ("ready" in event.data) resolve(worker);
    };
    worker.onerror = (event) => reject(new Error(`the worker failed to load: ${event.message}`));
  });
}

/** Runs a point in `worker`, answering its requests with `services`: its result. */
export function runInWorker(
  worker: Worker,
  point: { shape: Partial<ScaleShape>; dir: string },
  services: PointServices,
): Promise<PointResult> {
  const send = (message: ToWorker) => worker.postMessage(message);
  return new Promise((resolve) => {
    worker.onerror = (event) => {
      resolve({ failure: { kind: "crash", message: `the worker failed: ${event.message}` } });
    };
    worker.onmessage = async (event: MessageEvent<FromWorker>) => {
      const message = event.data;
      if ("bundle" in message) {
        const { id, input } = message.bundle;
        try {
          send({ bundled: { id, code: await services.bundle(input) } });
        } catch (error) {
          send({ bundled: { id, error: error instanceof Error ? error.message : String(error) } });
        }
      } else if ("mark" in message) {
        await services.mark(message.mark);
        send({ marked: message.mark });
      } else if ("result" in message) {
        resolve(message.result);
      }
    };
    send({ point });
  });
}
