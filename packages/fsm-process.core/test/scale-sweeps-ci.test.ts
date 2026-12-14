// The sweeps at CI size (`CI_SCALE_SWEEPS`, core/budgets.ts; statewalker-root#771): each
// dimension of the harness (src/conformance/scale-harness.ts) at two small sizes, on the Node run
// store. Correct at both, and its work, the same on every runner, grows no faster than linearly.
// The full sweeps, with times and memory, run only on demand (`pnpm scale:sweep`).
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { growth, runShape, sweepWork } from "../src/conformance/index.ts";
import { BASE_SHAPE, CI_SCALE_SWEEPS, sizeOf } from "../src/core/index.ts";
import { nodeBundler, nodeRunStore } from "../src/node/index.ts";
import { SCENARIO_TIMEOUT } from "./scenario-timeouts.ts";

/**
 * The costs a dimension is known to grow faster than linearly, each with the issue that fixes it.
 * `waiting` answers its leaves one turn at a time: the join reads every child on each answer.
 */
const KNOWN_SUPERLINEAR: Record<string, Record<string, string>> = {
  waiting: { "trigger inputs handed": "statewalker-fsm#280" },
};

const dirs: string[] = [];
afterEach(async () => {
  // A run may still write for a moment (ENOTEMPTY): retried.
  for (const dir of dirs.splice(0)) {
    await rm(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  }
});

describe("the sweeps at CI size", () => {
  for (const [dimension, sweep] of Object.entries(CI_SCALE_SWEEPS)) {
    it(
      `${dimension}: correct at each size, its work linear`,
      async () => {
        const points = [];
        for (const point of sweep.points) {
          const dir = await mkdtemp(join(tmpdir(), "fsm-sweep-ci-"));
          dirs.push(dir);
          const m = await runShape(
            { bundler: nodeBundler(), runStore: () => nodeRunStore(dir) },
            point,
          );
          points.push({ size: sizeOf({ ...BASE_SHAPE, ...point }, sweep.sizeOf), work: m.work });
        }
        for (const [name, cost] of Object.entries(sweepWork)) {
          if (KNOWN_SUPERLINEAR[dimension]?.[name]) continue;
          const g = growth(points.map((p) => ({ size: p.size, cost: cost(p.work) })));
          expect(g.verdict, `${name}: ${JSON.stringify(g.steps)}`).not.toBe("superlinear");
        }
      },
      SCENARIO_TIMEOUT,
    );
  }
});
