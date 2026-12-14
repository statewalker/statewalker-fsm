// One point of a sweep, in a process of its own (statewalker-root#771, #772): runs the harness's
// scenario at the shape given as JSON in argv[2] (or, given a list of operations as JSON in
// argv[3], those operations on it), on the Node run store in a temporary folder, and prints its
// result as the last line (scale-report.ts). Started by sweep.ts.
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  encodePointResult,
  type PointResult,
  runOperations,
  runShape,
} from "../../../src/conformance/index.ts";
import type { ScaleOperation, ScaleShape } from "../../../src/core/index.ts";
import { nodeBundler, nodeRunStore } from "../../../src/node/index.ts";

const shape = JSON.parse(process.argv[2] ?? "{}") as Partial<ScaleShape>;
const operations = process.argv[3] ? (JSON.parse(process.argv[3]) as ScaleOperation[]) : undefined;
const dir = await mkdtemp(join(tmpdir(), "fsm-sweep-"));
let result: PointResult;
try {
  const host = {
    bundler: nodeBundler(),
    runStore: () => nodeRunStore(join(dir, "runs")),
    cpuTime: () => {
      const { user, system } = process.cpuUsage();
      return (user + system) / 1000;
    },
    memory: () => {
      const { heapUsed, external } = process.memoryUsage();
      return heapUsed + external;
    },
    archiveStore: () => ({ files: nodeRunStore(join(dir, "archive")).files }),
  };
  result = operations
    ? { operations: await runOperations(host, shape, operations) }
    : { measures: await runShape(host, shape) };
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  result = { failure: { kind: "error", message: message.slice(0, 300) } };
}
await rm(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 }).catch(() => {});
process.stdout.write(`${encodePointResult(result)}\n`);
// The engines may hold timers: the point is done.
process.exit(0);
