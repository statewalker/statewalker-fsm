// One point of the browser sweep, in a process of its own (statewalker-root#773): runs the shape
// its arguments give (`decodePointArgs`) in a fresh Chromium (browser-point.ts) and prints its result as the last
// line (scale-report.ts). Started by sweep.ts, which kills it past the sweep's time limit.
import {
  decodePointArgs,
  encodePointResult,
  type PointResult,
} from "../../../src/conformance/index.ts";
import { SWEEP_POINT_LIMITS } from "../../../src/core/index.ts";
import { startScaleBrowser } from "./browser-point.ts";

const { shape } = decodePointArgs(process.argv.slice(2));
let result: PointResult;
try {
  const browser = await startScaleBrowser();
  try {
    result = await browser.run(shape, SWEEP_POINT_LIMITS.timeoutS * 1_000);
  } finally {
    await browser.dispose();
  }
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  result = { failure: { kind: "error", message: message.slice(0, 300) } };
}
process.stdout.write(`${encodePointResult(result)}\n`);
process.exit(0);
