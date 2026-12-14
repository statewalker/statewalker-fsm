// The operations at scale at CI size (`CI_SCALE_OPERATION_SWEEPS`, core/budgets.ts;
// statewalker-root#772): reload and cancel, terminate, the history operations (paging, restore
// and time travel, Restart from here, archive) and migrating runs, each on the harness's
// scenario (src/conformance/scale-operations.ts) at two small sizes on the Node run store.
// Correct at both, and each operation's work, the same on every runner, grows no faster than
// linearly. The full sweeps, with times and memory, run only on demand (`pnpm scale:sweep`).
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { growth, prepareShape, runOperations, sweepWork } from "../src/conformance/index.ts";
import { marksOf } from "../src/conformance/scale-operations.ts";
import { BASE_SHAPE, CI_SCALE_OPERATION_SWEEPS, sizeOf } from "../src/core/index.ts";
import { nodeBundler, nodeRunStore } from "../src/node/index.ts";
import { SCENARIO_TIMEOUT } from "./scenario-timeouts.ts";

const dirs: string[] = [];
const tempDir = async () => {
  const dir = await mkdtemp(join(tmpdir(), "fsm-ops-ci-"));
  dirs.push(dir);
  return dir;
};
afterEach(async () => {
  // A run may still write for a moment (ENOTEMPTY): retried.
  for (const dir of dirs.splice(0)) {
    await rm(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  }
});

describe("the operations at CI size", () => {
  for (const [group, sweep] of Object.entries(CI_SCALE_OPERATION_SWEEPS)) {
    it(
      `${group} (${sweep.operations.join(", ")}): correct at each size, each one's work linear`,
      async () => {
        const points = [];
        for (const point of sweep.points) {
          const dir = await tempDir();
          const archive = await tempDir();
          const m = await runOperations(
            {
              bundler: nodeBundler(),
              runStore: () => nodeRunStore(dir),
              archiveStore: () => ({ files: nodeRunStore(archive).files }),
            },
            point,
            sweep.operations,
          );
          expect(Object.keys(m.operations).sort()).toEqual([...sweep.operations].sort());
          const archived = m.operations.archive;
          if (archived) {
            // Archiving and reloading are told apart (statewalker-fsm#230): their parts add up.
            const d = archived.details;
            expect(d.archiveRead + d.reloadRead).toBe(sweepWork["bytes read"](archived.work));
            expect(d.archiveStored + d.reloadStored).toBe(sweepWork["bytes stored"](archived.work));
            expect(d.reloadStored).toBeGreaterThan(0);
          }
          points.push({ size: sizeOf({ ...BASE_SHAPE, ...point }, sweep.sizeOf), m });
        }
        for (const operation of sweep.operations) {
          for (const [name, cost] of Object.entries(sweepWork)) {
            const g = growth(
              points.map((p) => ({
                size: p.size,
                cost: cost(p.m.operations[operation]?.work ?? ({} as never)),
              })),
            );
            expect(g.verdict, `${operation}, ${name}: ${JSON.stringify(g.steps)}`).not.toBe(
              "superlinear",
            );
          }
        }
      },
      SCENARIO_TIMEOUT,
    );
  }
});

describe("the marks read before an operation is measured", () => {
  it(
    "hold the step Restart from here starts at: the last step at or before the 1 % mark",
    async () => {
      const dir = await tempDir();
      const prepared = await prepareShape(
        { bundler: nodeBundler(), runStore: () => nodeRunStore(dir) },
        { entries: 1_000 },
      );
      await prepared.handles[0].finished;
      const { history } = prepared.setup;
      await history.settled(prepared.runIds[0]);
      const marks = await marksOf(history, prepared.runIds[0]);
      const { entries } = await history.page(prepared.runIds[0]);
      const steps = entries.filter((e) => e.type === "step").map((e) => e.stamp);
      expect(marks.count).toBe(entries.length);
      expect(steps).toContain(marks.earlyStep);
      expect(marks.earlyStep <= marks.early).toBe(true);
      expect(steps.filter((s) => s > marks.earlyStep && s <= marks.early)).toEqual([]);
    },
    SCENARIO_TIMEOUT,
  );
});
