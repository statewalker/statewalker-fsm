// One point of a sweep, in a process of its own (statewalker-root#771): runs the harness's
// scenario at the shape given as JSON in argv[2], on the Node run store in a temporary folder, and
// prints its result as the last line (scale-report.ts). Started by sweep.ts.
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { encodePointResult, type PointResult, runShape } from "../../../src/conformance/index.ts";
import type { ScaleShape } from "../../../src/core/index.ts";
import { nodeBundler, nodeRunStore } from "../../../src/node/index.ts";

const shape = JSON.parse(process.argv[2] ?? "{}") as Partial<ScaleShape>;
const dir = await mkdtemp(join(tmpdir(), "fsm-sweep-"));
let result: PointResult;
try {
  const measures = await runShape(
    {
      bundler: nodeBundler(),
      runStore: () => nodeRunStore(dir),
      cpuTime: () => {
        const { user, system } = process.cpuUsage();
        return (user + system) / 1000;
      },
      memory: () => {
        const { heapUsed, external } = process.memoryUsage();
        return heapUsed + external;
      },
    },
    shape,
  );
  result = { measures };
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  result = { failure: { kind: "error", message: message.slice(0, 300) } };
}
await rm(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 }).catch(() => {});
process.stdout.write(`${encodePointResult(result)}\n`);
// The engines may hold timers: the point is done.
process.exit(0);
