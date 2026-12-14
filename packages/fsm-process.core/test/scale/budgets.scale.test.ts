// The scale scenario on Node, against the budgets of core/budgets.ts (statewalker-root#664), run
// only on demand (`pnpm test:scale`), never in a pull request's CI (statewalker-root#771): the
// Node run store on a temporary folder, at full size; the CPU and work budgets gated, the timing
// ones as the best of 3 attempts; wall time reported as a warning (statewalker-fsm#195).
import { appendFileSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, expect, it } from "vitest";
import { runScale, wallWarnings } from "../../src/conformance/index.ts";
import { SCALE_BUDGETS } from "../../src/core/index.ts";
import { nodeBundler, nodeRunStore } from "../../src/node/index.ts";
import { bestOf } from "./best-of.ts";

/** The CPU time this process has used, in ms (user and system, its threads included). */
const cpuTime = () => {
  const { user, system } = process.cpuUsage();
  return (user + system) / 1000;
};

/** A warning on stderr and, on GitHub Actions, in the job summary. */
const warn = (line: string) => {
  process.stderr.write(`warning: ${line}\n`);
  const summary = process.env.GITHUB_STEP_SUMMARY;
  if (summary) appendFileSync(summary, `- :warning: ${line}\n`);
};

const dirs: string[] = [];
afterEach(async () => {
  for (const dir of dirs.splice(0)) await rm(dir, { recursive: true, force: true });
});

it(
  "the scale scenario meets its budgets on Node: its work, its CPU time (best of 3 attempts, test/scale/best-of.ts)",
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
          cpuTime,
        });
        sample();
        const rss = process.resourceUsage().maxRSS * 1024;
        process.stderr.write(
          `scale (attempt ${attempt + 1}): ${JSON.stringify({ ...measures, peakBytes: peak, rss })}\n`,
        );
        expect(peak).toBeLessThanOrEqual(SCALE_BUDGETS.peakBytes);
        for (const over of wallWarnings(measures, SCALE_BUDGETS)) {
          warn(`scale attempt ${attempt + 1}: wall time over budget (not gated): ${over}`);
        }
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
