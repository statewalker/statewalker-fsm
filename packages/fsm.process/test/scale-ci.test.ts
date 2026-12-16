// The scale gate of a pull request's CI (statewalker-root#771): the scale scenario at the CI size
// (`CI_SCALE`, core/budgets.ts), on the Node run store, checked for correctness and for its work
// counts, the same on every runner. The full size runs only through the explicit command
// (`pnpm test:scale`, `pnpm scale:sweep`): a test in CI has about `CI_TEST_WALL_MS` of wall clock
// (the human's rule, 2026-12-14). Wall time is reported over it, not gated (statewalker-fsm#195).
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, expect, it } from "vitest";
import { overScaleWork, runScale } from "../src/conformance/index.ts";
import {
  CI_SCALE,
  CI_SCALE_ANSWERS_WORK_BUDGETS,
  CI_SCALE_WORK_BUDGETS,
  CI_TEST_WALL_MS,
  SCALE_BUDGETS,
} from "../src/core/index.ts";
import { nodeBundler, nodeRunStore } from "../src/node/index.ts";
import { SCENARIO_TIMEOUT } from "./scenario-timeouts.ts";

const dirs: string[] = [];
afterEach(async () => {
  // A run may still write for a moment (ENOTEMPTY): retried.
  for (const dir of dirs.splice(0)) {
    await rm(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  }
});

it("the CI size is a small fraction of the full scale scenario", () => {
  expect(CI_SCALE).toBeGreaterThan(0);
  expect(CI_SCALE).toBeLessThanOrEqual(0.05);
  expect(CI_TEST_WALL_MS).toBe(2_000);
  // The CI's work budgets are their own, smaller than the full size's.
  expect(CI_SCALE_WORK_BUDGETS.appends).toBeLessThan(SCALE_BUDGETS.entries);
});

it(
  "the scale scenario at the CI size is correct and does no more work than budgeted",
  async () => {
    const dir = await mkdtemp(join(tmpdir(), "fsm-scale-ci-"));
    dirs.push(dir);
    const begin = performance.now();
    const measures = await runScale({
      bundler: nodeBundler(),
      runStore: () => nodeRunStore(dir),
      scale: CI_SCALE,
    });
    const wallMs = performance.now() - begin;
    expect(measures.entries).toBeGreaterThanOrEqual(measures.size.entries);
    expect(
      overScaleWork(measures, CI_SCALE_WORK_BUDGETS, CI_SCALE_ANSWERS_WORK_BUDGETS),
      JSON.stringify(measures.work),
    ).toEqual([]);
    if (wallMs > CI_TEST_WALL_MS) {
      process.stderr.write(`warning: the CI scale test took ${Math.round(wallMs)} ms\n`);
    }
    // Only stops a hang: a slow runner stalled a 50 ms test for 5.2 s (statewalker-fsm#196).
  },
  SCENARIO_TIMEOUT,
);
