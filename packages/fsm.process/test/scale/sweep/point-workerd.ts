// One point of the workerd sweep, in a process of its own (statewalker-root#773): runs the shape
// its arguments give (`decodePointArgs`) in the Durable Object its host names (`engine`, default,
// or `run`; workerd-point.ts) and prints its result as the last line (scale-report.ts). Started by
// sweep.ts.
import {
  decodePointArgs,
  encodePointResult,
  type PointResult,
} from "../../../src/conformance/index.ts";
import { startScaleWorkerd } from "./workerd-point.ts";
import { workerdObjectOf } from "./workerd-protocol.ts";

const { shape, host } = decodePointArgs(process.argv.slice(2));
const object = workerdObjectOf(host);
let result: PointResult;
try {
  // A fresh workerd per point: its memory and its loaded isolates are the point's own.
  const workerd = await startScaleWorkerd();
  try {
    result = await workerd.run(shape, object);
  } finally {
    await workerd.dispose();
  }
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  result = { failure: { kind: "error", message: message.slice(0, 300) } };
}
process.stdout.write(`${encodePointResult(result)}\n`);
process.exit(0);
