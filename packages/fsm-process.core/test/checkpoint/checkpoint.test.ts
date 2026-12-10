// PROTOTYPE (statewalker-root#687, aspect 4) on Node: identity from every checkpoint, then the
// cost per step and the reload time on nodeRunStore. `BENCH=1` runs the measurements.
import { appendFile, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { performance } from "node:perf_hooks";
import { afterAll, describe, expect, it } from "vitest";
import { nodeBundler, nodeRunStore } from "../../src/node/index.ts";
import {
  type BenchHost,
  checkIdentical,
  environment,
  type Mode,
  plan,
  reload,
  runSteps,
  type Workload,
} from "./bench.ts";

const dirs: string[] = [];
afterAll(async () => {
  for (const d of dirs) await rm(d, { recursive: true, force: true });
});
const host: BenchHost = {
  bundler: nodeBundler(),
  async runStore() {
    const dir = await mkdtemp(join(tmpdir(), "ckpt-"));
    dirs.push(dir);
    return nodeRunStore(dir);
  },
  now: () => performance.now(),
};

describe("a run continues identically from any checkpoint (Node)", () => {
  for (const mode of ["commit", "commit64", "log", "snapshot"] as const) {
    for (const workload of ["loop", "expense"] as const) {
      it(`${mode}, ${workload}`, async () => {
        const result = await checkIdentical(host, mode, workload, 12);
        expect(result.mismatches).toEqual([]);
        expect(result.checked).toBe(11);
      }, 120_000);
    }
  }
});

const bench = process.env.BENCH ? describe : describe.skip;
bench("cost per step and reload time (Node)", () => {
  it("measures", async () => {
    const rows: unknown[] = [];
    const sizes = (process.env.STEPS ?? "10,100,500,1000").split(",").map(Number);
    const modes = (process.env.MODES ?? "none,commit,commit64,log,snapshot").split(",") as Mode[];
    const workloads = (process.env.WORKLOADS ?? "loop,expense,pure").split(",") as Workload[];
    for (const { workload, mode, steps } of plan(workloads, modes, sizes)) {
      {
        const env = await environment(host, workload);
        const r = await runSteps(host, env, mode, workload, steps);
        const re = mode === "none" ? undefined : await reload(host, env, mode);
        rows.push({ ...r, ...r.repo, repo: undefined, ...re });
        if (process.env.OUT) await appendFile(process.env.OUT, `${JSON.stringify(rows.at(-1))}\n`);
      }
    }
  }, 3_600_000);
});

describe("negative control: a handler that appends to a file (not idempotent) diverges", () => {
  for (const mode of ["commit", "log", "snapshot"] as const) {
    it(mode, async () => {
      const result = await checkIdentical(host, mode, "counter", 6);
      console.log(mode, result.mismatches.length, result.mismatches[0]?.slice(0, 300));
      expect(result.mismatches.length).toBeGreaterThan(0);
    }, 120_000);
  }
});
