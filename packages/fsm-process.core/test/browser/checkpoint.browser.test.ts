// The cost of a checkpoint at every leaf entry in a browser Worker, on OPFS (as the browser host
// runs). Always: a short run of each workload commits only at its start. With VITE_BENCH=1: 1000
// leaf entries (VITE_STEPS), the results printed as JSON lines.
import { describe, expect, it } from "vitest";
import type { BenchResult } from "../checkpoint/bench.ts";
import { inWorker } from "./opfs-util.ts";

const env = (import.meta as unknown as { env: Record<string, string | undefined> }).env;

async function measure(steps: number) {
  const details = new Map<string, unknown>();
  const results = await inWorker("bench on OPFS", "bench", { steps, details });
  for (const [name, error] of results) if (error) throw new Error(`${name}: ${error}`);
  return details as Map<string, BenchResult>;
}

describe("checkpoints in a Worker on OPFS", () => {
  it("100 leaf entries make one run commit, at the start", async () => {
    const results = await measure(100);
    expect([...results.values()].map((r) => [r.workload, r.commits])).toEqual([
      ["loop", 1],
      ["expense", 1],
    ]);
  }, 300_000);
});

const bench = env.VITE_BENCH ? describe : describe.skip;
bench("cost per step at 1000 leaf entries (OPFS)", () => {
  it("measures", async () => {
    const results = await measure(Number(env.VITE_STEPS ?? 1000));
    for (const result of results.values()) {
      console.log(`BENCH ${JSON.stringify({ runtime: "opfs", ...result })}`);
    }
  }, 3_600_000);
});
