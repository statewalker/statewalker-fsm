// The scale scenario on Node, against the budgets of core/budgets.ts (statewalker-root#664): the
// Node run store on a temporary folder, at full size; the timing budgets as the best of 3 attempts.
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, expect, it } from "vitest";
import { runScale } from "../../src/conformance/index.ts";
import { SCALE_BUDGETS } from "../../src/core/index.ts";
import { nodeBundler, nodeRunStore } from "../../src/node/index.ts";
import { bestOf } from "./best-of.ts";

const dirs: string[] = [];
afterEach(async () => {
  for (const dir of dirs.splice(0)) await rm(dir, { recursive: true, force: true });
});

it(
  "the scale scenario meets its budgets on Node (best of 3 attempts, test/scale/best-of.ts)",
  async () => {
    const { attempts } = await bestOf(3, async (attempt) => {
      const dir = await mkdtemp(join(tmpdir(), "fsm-scale-"));
      dirs.push(dir);
      // The memory the run holds, sampled (core/budgets.ts, `peakBytes`): a bound on every
      // attempt, not only the fastest.
      let peak = 0;
      const sample = () => {
        const { heapUsed, external } = process.memoryUsage();
        peak = Math.max(peak, heapUsed + external);
      };
      const sampler = setInterval(sample, 25);
      try {
        // Every correctness check runs on every attempt; the timing budgets are bestOf's.
        const measures = await runScale({
          bundler: nodeBundler(),
          runStore: () => nodeRunStore(dir),
        });
        sample();
        const rss = process.resourceUsage().maxRSS * 1024;
        process.stderr.write(
          `scale (attempt ${attempt + 1}): ${JSON.stringify({ ...measures, peakBytes: peak, rss })}\n`,
        );
        expect(peak).toBeLessThanOrEqual(SCALE_BUDGETS.peakBytes);
        return measures;
      } finally {
        clearInterval(sampler);
        await rm(dir, { recursive: true, force: true });
      }
    });
    expect(attempts.length).toBeGreaterThan(0);
  },
  // The budget is checked by bestOf; this only stops runs far past it.
  SCALE_BUDGETS.totalMs * 6,
);
