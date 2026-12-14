// The browser sweep's page (statewalker-root#773), served by browser-point.ts: runs a point in a
// new Worker (browser-worker.ts), its bundles and marks answered by the Node driver's exposed
// functions.
import type { PointResult } from "../../../src/conformance/index.ts";
import type { ScaleShape } from "../../../src/core/index.ts";
import { type PointServices, runInWorker, workerReady } from "./browser-protocol.ts";

declare global {
  interface Window {
    /** Exposed by the driver. */
    sweepBundle: PointServices["bundle"];
    sweepMark: PointServices["mark"];
    /** Called by the driver: the point's result. */
    runPoint(shape: Partial<ScaleShape>, dir: string): Promise<PointResult>;
  }
}

window.runPoint = async (shape, dir) => {
  const worker = await workerReady(new Worker("/worker.js", { type: "module" }));
  try {
    return await runInWorker(
      worker,
      { shape, dir },
      { bundle: (input) => window.sweepBundle(input), mark: (name) => window.sweepMark(name) },
    );
  } finally {
    worker.terminate();
  }
};
