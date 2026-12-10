// PROTOTYPE (statewalker-root#687, aspect 4) in workerd: the checkpoint bench in a Durable Object
// on its SQLite store. Run with the workerd config:
//   pnpm exec vitest --run --config vitest.workerd.config.ts --dir test/checkpoint
// `BENCH=1` measures (`OUT=<file>` collects JSON lines); times are taken from Node around each call.
import { appendFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startWorkerd, type Workerd } from "../workerd/harness.ts";
import { type Mode, plan, type Workload } from "./bench.ts";

let workerd: Workerd;
beforeAll(async () => {
  workerd = await startWorkerd(fileURLToPath(new URL("./worker.ts", import.meta.url)));
});
afterAll(() => workerd?.dispose());

describe("a run continues identically from any checkpoint (workerd, DO SQLite)", () => {
  for (const mode of ["commit", "commit64", "log", "snapshot"] as const) {
    it(mode, async () => {
      for (const workload of ["loop", "expense"]) {
        const r = await workerd.call<{ checked: number; mismatches: string[] }>("/checkpoint", {
          suite: "checkpoint",
          test: `identical-${mode}-${workload}`,
          op: "identical",
          mode,
          workload,
          steps: 8,
        });
        expect(r.mismatches).toEqual([]);
        expect(r.checked).toBe(7);
      }
    }, 300_000);
  }
});

const bench = process.env.BENCH ? describe : describe.skip;
bench("cost per step and reload time (workerd, DO SQLite)", () => {
  it("measures", async () => {
    const sizes = (process.env.STEPS ?? "10,100,500,1000").split(",").map(Number);
    const modes = (process.env.MODES ?? "none,commit,commit64,log,snapshot").split(",") as Mode[];
    const workloads = (process.env.WORKLOADS ?? "loop,expense,pure").split(",") as Workload[];
    for (const { workload, mode, steps } of plan(workloads, modes, sizes)) {
      {
        const test = `bench-${workload}-${mode}-${steps}`;
        const body = { suite: "checkpoint", test, workload, mode, steps };
        const t0 = performance.now();
        const r = await workerd.call<Record<string, unknown>>("/checkpoint", {
          ...body,
          op: "run",
        });
        const ms = performance.now() - t0;
        let re: Record<string, unknown> = {};
        if (mode !== "none") {
          const t1 = performance.now();
          re = await workerd.call("/checkpoint", { ...body, op: "reload" });
          re.reloadCallMs = performance.now() - t1;
        }
        const row = {
          ...r,
          ...(r.repo as object),
          repo: undefined,
          ...re,
          innerMs: r.ms,
          ms,
          msPerStep: ms / steps,
        };
        if (process.env.OUT) await appendFile(process.env.OUT, `${JSON.stringify(row)}\n`);
      }
    }
  }, 3_600_000);
});
