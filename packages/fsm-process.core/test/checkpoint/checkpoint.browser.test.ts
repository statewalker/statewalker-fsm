// PROTOTYPE (statewalker-root#687, aspect 4) in Chromium: the checkpoint bench in a Worker on OPFS.
//   pnpm exec vitest --run --config vitest.browser.config.ts test/checkpoint
// The measurements run when `?bench` sizes are given through the BENCH_STEPS define (see below).
import { describe, expect, it } from "vitest";
import { commands } from "vitest/browser";

const rowsSeen: unknown[] = [];
function inWorker(request: object): Promise<Record<string, unknown>[]> {
  const worker = new Worker(new URL("./opfs-worker.ts", import.meta.url), { type: "module" });
  const out: Record<string, unknown>[] = [];
  return new Promise<Record<string, unknown>[]>((resolve, reject) => {
    worker.onerror = (e) => reject(new Error(e.message));
    worker.onmessage = (m) => {
      if (m.data.done) return resolve(out);
      out.push(m.data);
      console.log(`ROW ${JSON.stringify(m.data)}`);
      rowsSeen.push(m.data);
    };
    worker.postMessage(request);
  }).finally(() => worker.terminate());
}

describe("a run continues identically from any checkpoint (browser, OPFS)", () => {
  it("commit, log, snapshot × loop, expense", async () => {
    const rows = await inWorker({
      op: "identical",
      modes: ["commit", "commit64", "log", "snapshot"],
      workloads: ["loop", "expense"],
    });
    expect(rows.filter((r) => r.error)).toEqual([]);
    for (const r of rows) {
      expect(r.mismatches, `${r.mode} ${r.workload}`).toEqual([]);
      expect(r.checked).toBe(7);
    }
  }, 600_000);
});

// The plan: edit bench-plan.json (`steps: ""` skips the measurements).
import plan from "./bench-plan.json";

const __BENCH__ = plan as { steps?: string; modes?: string; workloads?: string };
const steps = __BENCH__.steps;
describe.runIf(!!steps)("cost per step and reload time (browser, OPFS)", () => {
  it("measures", async () => {
    const rows = await inWorker({
      op: "bench",
      sizes: (steps as string).split(",").map(Number),
      modes: (__BENCH__.modes ?? "none,commit,commit64,log,snapshot").split(","),
      workloads: (__BENCH__.workloads ?? "loop,expense,pure").split(","),
    });
    expect(rows.filter((r) => r.error)).toEqual([]);
    // The rows go to a file next to this test (gitignored by name: bench-out.jsonl).
    await commands.writeFile("./bench-out.jsonl", rows.map((r) => JSON.stringify(r)).join("\n"));
  }, 3_600_000);
});
