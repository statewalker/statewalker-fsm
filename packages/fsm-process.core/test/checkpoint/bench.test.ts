// The cost of a checkpoint at every leaf entry on Node (nodeRunStore on a temporary folder).
// Always: a short run commits only at its start. With BENCH=1: 1000 leaf entries of each
// workload, written as JSON lines to BENCH_OUT (or the test's output).
import { appendFile, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { performance } from "node:perf_hooks";
import { afterAll, describe, expect, it } from "vitest";
import { nodeBundler, nodeRunStore } from "../../src/node/index.ts";
import { type BenchHost, bench } from "./bench.ts";

const dirs: string[] = [];
afterAll(async () => {
  for (const d of dirs) await rm(d, { recursive: true, force: true });
});
const host: BenchHost = {
  bundler: nodeBundler(),
  async runStore() {
    const dir = await mkdtemp(join(tmpdir(), "fsm-bench-"));
    dirs.push(dir);
    return nodeRunStore(dir);
  },
  now: () => performance.now(),
};

describe("checkpoints on Node", () => {
  for (const workload of ["loop", "expense"] as const) {
    it(`${workload}: 100 leaf entries make one run commit, at the start`, async () => {
      const result = await bench(host, workload, 100);
      expect(result.commits).toBe(1);
    }, 60_000);
  }
});

const measure = process.env.BENCH ? describe : describe.skip;
measure("cost per step at 1000 leaf entries (Node)", () => {
  for (const workload of ["loop", "expense"] as const) {
    it(workload, async () => {
      const steps = Number(process.env.STEPS ?? 1000);
      const result = await bench(host, workload, steps);
      const line = `${JSON.stringify({ runtime: "node", ...result })}\n`;
      if (process.env.BENCH_OUT) await appendFile(process.env.BENCH_OUT, line);
      else process.stdout.write(line);
    }, 600_000);
  }
});
