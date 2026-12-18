// The cost of a checkpoint at every leaf entry in a browser Worker, on OPFS (as the browser host
// runs). Always: a short run of each workload (10 leaf entries, within the CI test budget) commits
// only at its start. With VITE_BENCH=1: 1000 leaf entries (VITE_STEPS), the results printed as JSON
// lines.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { BenchResult } from "../checkpoint/bench.ts";
import { openWorker } from "./test-worker.ts";

const env = (import.meta as unknown as { env: Record<string, string | undefined> }).env;

// One Worker for the file, started (and esbuild-wasm initialized) before the tests.
let worker: ReturnType<typeof openWorker>;
beforeAll(async () => {
  worker = openWorker();
  await worker.run("bench on OPFS", "bench", { only: [] });
});
afterAll(() => worker.terminate());

async function measure(steps: number, only?: string[]) {
  const details = new Map<string, unknown>();
  const results = await worker.run("bench on OPFS", "bench", {
    steps,
    details,
    ...(only ? { only } : {}),
  });
  for (const [name, error] of results) if (error) throw new Error(`${name}: ${error}`);
  return details as Map<string, BenchResult>;
}

describe("checkpoints in a Worker on OPFS", () => {
  // A test per workload: each builds and starts its own run.
  for (const workload of ["loop", "expense"]) {
    it(`${workload}: 10 leaf entries make one run commit, at the start`, async () => {
      const results = await measure(10, [workload]);
      expect([...results.values()].map((r) => [r.workload, r.commits])).toEqual([[workload, 1]]);
    });
  }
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
