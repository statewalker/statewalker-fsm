// The cost of a checkpoint at every leaf entry in a Durable Object, on its SQLite storage. Always:
// a short run commits only at its start. With BENCH=1: 1000 leaf entries of each workload,
// written as JSON lines to BENCH_OUT (or the test's output).
import { appendFile } from "node:fs/promises";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { BenchResult } from "../checkpoint/bench.ts";
import { startWorkerd, type Workerd } from "./harness.ts";

let workerd: Workerd;
beforeAll(async () => {
  workerd = await startWorkerd();
});
afterAll(() => workerd?.dispose());

type Measured = { ok: true; result: BenchResult } | { ok: false; error: string };
let runs = 0;
async function measure(workload: string, steps: number) {
  // Each measurement in its own object (named by the test).
  const out = await workerd.call<Measured>("/port", {
    suite: "bench",
    test: `${workload}:${steps}:${++runs}`,
  });
  if (!out.ok) throw new Error(out.error);
  return out.result;
}

describe("checkpoints in a Durable Object", () => {
  for (const workload of ["loop", "expense"] as const) {
    it(`${workload}: 100 leaf entries make one run commit, at the start`, async () => {
      expect((await measure(workload, 100)).commits).toBe(1);
    });
  }
});

const bench = process.env.BENCH ? describe : describe.skip;
bench("cost per step at 1000 leaf entries (Durable Object SQLite)", () => {
  for (const workload of ["loop", "expense"] as const) {
    it(workload, async () => {
      const result = await measure(workload, Number(process.env.STEPS ?? 1000));
      const line = `${JSON.stringify({ runtime: "durable-object-sqlite", ...result })}\n`;
      if (process.env.BENCH_OUT) await appendFile(process.env.BENCH_OUT, line);
      else process.stdout.write(line);
    }, 600_000);
  }
});
