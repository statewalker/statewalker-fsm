// The scale scenario on Node, against the budgets of core/budgets.ts (statewalker-root#664): the
// Node run store on a temporary folder, at full size.
// PROTOTYPE (statewalker-fsm#195): the gate is on work counts (SCALE_COUNT_BUDGETS), which do not
// depend on the runner; wall time is only a warning (stderr, and $GITHUB_STEP_SUMMARY when set).
// SCALE_ATTEMPTS (default 1) runs the scenario several times to compare counts; SCALE_SLOW=
// cpu|io|algo makes a deliberately slow build (test/scale/counting.ts).
import { appendFileSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, expect, it } from "vitest";
import { overBudget, runScale } from "../../src/conformance/index.ts";
import { overCountBudget, SCALE_BUDGETS, SCALE_COUNT_BUDGETS } from "../../src/core/index.ts";
import { nodeBundler, nodeRunStore } from "../../src/node/index.ts";
import { calibrate } from "./calibrate.ts";
import { countingLoader, countingStore, countJson, cpuHog, newCounts } from "./counting.ts";

const dirs: string[] = [];
afterEach(async () => {
  for (const dir of dirs.splice(0)) await rm(dir, { recursive: true, force: true });
});

const ATTEMPTS = Number(process.env.SCALE_ATTEMPTS ?? 1);

it(
  "the scale scenario meets its count budgets on Node; wall time is a warning",
  async () => {
    const failures: string[] = [];
    for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
      const dir = await mkdtemp(join(tmpdir(), "fsm-scale-"));
      dirs.push(dir);
      let peak = 0;
      const sample = () => {
        const { heapUsed, external } = process.memoryUsage();
        peak = Math.max(peak, heapUsed + external);
      };
      const sampler = setInterval(sample, 25);
      const calibration = await calibrate(3);
      const counts = newCounts();
      const written = new Set<string>();
      const stopHog = cpuHog();
      const restoreJson = countJson(counts);
      const cpu0 = process.cpuUsage();
      try {
        const measures = await runScale({
          bundler: nodeBundler(),
          runStore: () => countingStore(nodeRunStore(dir), counts, written),
          loader: countingLoader(counts),
        });
        const cpu = process.cpuUsage(cpu0);
        restoreJson();
        stopHog();
        sample();
        counts.pathsWritten = written.size;
        const rss = process.resourceUsage().maxRSS * 1024;
        const slow = process.env.SCALE_SLOW ?? "";
        process.stderr.write(
          `scale-json: ${JSON.stringify({ attempt: attempt + 1, slow, ...measures, peakBytes: peak, rss, cpuUserMs: cpu.user / 1000, cpuSystemMs: cpu.system / 1000, calibrationMs: calibration.calibrationMs, calibrationPasses: calibration.passes, counts })}\n`,
        );
        const wallOver = overBudget(measures, SCALE_BUDGETS);
        if (wallOver.length) {
          const line = `warning: scale wall time over budget (not a failure): ${wallOver.join(", ")}`;
          process.stderr.write(`${line}\n`);
          if (process.env.GITHUB_STEP_SUMMARY)
            appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${line}\n`);
        }
        expect(peak).toBeLessThanOrEqual(SCALE_BUDGETS.peakBytes);
        const over = overCountBudget(counts, SCALE_COUNT_BUDGETS);
        if (over.length) failures.push(`attempt ${attempt + 1}: ${over.join(", ")}`);
      } finally {
        restoreJson();
        stopHog();
        clearInterval(sampler);
        await rm(dir, { recursive: true, force: true });
      }
    }
    // The measurement branch records; it does not gate.
    if (!process.env.SCALE_MEASURE_ONLY) expect(failures).toEqual([]);
  },
  Number(process.env.SCALE_TIMEOUT_MS ?? SCALE_BUDGETS.totalMs * 6) * ATTEMPTS,
);
