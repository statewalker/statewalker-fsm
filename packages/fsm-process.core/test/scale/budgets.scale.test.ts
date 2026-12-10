// The scale scenario on Node, against the budgets of core/budgets.ts (statewalker-root#664): the
// Node run store on a temporary folder, at full size.
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, expect, it } from "vitest";
import { runScale } from "../../src/conformance/index.ts";
import { SCALE_BUDGETS } from "../../src/core/index.ts";
import { nodeBundler, nodeRunStore } from "../../src/node/index.ts";

const dirs: string[] = [];
afterEach(async () => {
  for (const dir of dirs.splice(0)) await rm(dir, { recursive: true, force: true });
});

it(
  "the scale scenario meets its budgets on Node",
  async () => {
    const dir = await mkdtemp(join(tmpdir(), "fsm-scale-"));
    dirs.push(dir);
    // The memory the run holds, sampled (core/budgets.ts, `peakBytes`).
    let peak = 0;
    const sample = () => {
      const { heapUsed, external } = process.memoryUsage();
      peak = Math.max(peak, heapUsed + external);
    };
    const sampler = setInterval(sample, 25);
    try {
      const measures = await runScale(
        { bundler: nodeBundler(), runStore: () => nodeRunStore(dir) },
        { budgets: SCALE_BUDGETS },
      );
      sample();
      const rss = process.resourceUsage().maxRSS * 1024;
      process.stderr.write(`scale: ${JSON.stringify({ ...measures, peakBytes: peak, rss })}\n`);
    } finally {
      clearInterval(sampler);
    }
    expect(peak).toBeLessThanOrEqual(SCALE_BUDGETS.peakBytes);
  },
  // The budget is checked inside; this only stops a run far past it.
  SCALE_BUDGETS.totalMs * 3,
);
