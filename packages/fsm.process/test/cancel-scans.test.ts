// Cancelling a run with many waiting sub-processes (statewalker-fsm#271): its CPU grew
// superlinearly while its store and process-code work grew linearly. Every data change and every
// commit of the cancel asked whether the run still waits for an answer by copying every record of
// every instance of the run (`RunData.list()`): a run-wide scan per cancelled instance. The copies
// of state-data records the engine makes during a cancel must grow no faster than the run.
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { afterEach, describe, expect, it, vi } from "vitest";
import { growth, prepareShape, user } from "../src/conformance/index.ts";
import { Forms } from "../src/core/forms.ts";
import { type Engine, type EngineEvents, filesRunStore } from "../src/core/index.ts";
import { nodeBundler } from "../src/node/index.ts";
import { SCENARIO_TIMEOUT } from "./scenario-timeouts.ts";

const host = () => ({
  bundler: nodeBundler(),
  runStore: () => filesRunStore(new MemFilesApi()),
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("cancelling a run with waiting sub-processes", () => {
  it(
    "copies the run's state-data records a number of times linear in its instances",
    async () => {
      const copies = vi.spyOn(Forms.prototype, "records");
      const points: Array<{ size: number; cost: number }> = [];
      for (const waiting of [4, 32]) {
        const p = await prepareShape(host(), { width: waiting, depth: 1, waiting });
        copies.mockClear();
        for (const [i, run] of p.runIds.entries()) {
          const end = await p.handles[i].cancel({ actor: user });
          expect(end.status).toBe("cancelled");
          await p.setup.history.settled(run);
        }
        points.push({ size: p.perRun, cost: copies.mock.calls.length });
      }
      const g = growth(points);
      expect(g.verdict, `record copies per cancel: ${JSON.stringify(points)}`).toBe("linear");
    },
    SCENARIO_TIMEOUT,
  );

  it(
    "reads whether the run waits for an answer as a scan of its records would, at every event",
    async () => {
      const p = await prepareShape(host(), { width: 3, depth: 2, waiting: 6 });
      const run = p.runIds[0];
      const checked: string[] = [];
      const disagreed: string[] = [];
      const watch = (engine: Engine) => {
        const events: Array<keyof EngineEvents> = [
          "instance.started",
          "instance.ended",
          "state.data",
          "state.data.removed",
          "trigger.evaluated",
          "run.committed",
        ];
        for (const name of events) {
          engine.bus.on(name, () => {
            const data = engine.data(run);
            if (!data) return;
            const scanned = data
              .list()
              .some(({ record }) => record.type === "request" && record.request.status === "open");
            checked.push(name);
            if (data.hasOpenRequest() !== scanned) disagreed.push(`${name}: scanned ${scanned}`);
          });
        }
      };
      // At rest, its waiting leaves parked out of the hot set: it waits.
      expect(p.setup.engine.data(run)?.hasOpenRequest()).toBe(true);
      // Reloaded by another engine: every leaf resumes parked, still waiting.
      expect(p.setup.engine.release(run)).toBeTruthy();
      const other = p.setup.another();
      watch(other.engine);
      const handle = await other.history.resume(run);
      await other.history.settled(run);
      expect(other.engine.data(run)?.hasOpenRequest()).toBe(true);
      // Cancelled: the leaves wake, their requests are withdrawn, every instance ends.
      const end = await handle.cancel({ actor: user });
      expect(end.status).toBe("cancelled");
      await other.history.settled(run);
      expect(checked.length).toBeGreaterThan(p.perRun);
      expect(disagreed).toEqual([]);
    },
    SCENARIO_TIMEOUT,
  );

  it(
    "makes a number of run commits that does not grow with its instances",
    async () => {
      // A run commit rewrites the run's `instances/` tree, one entry per instance: one per
      // cancelled child made the cancel quadratic (as one per ended child did, statewalker-root#664).
      const commits: number[] = [];
      for (const waiting of [4, 32]) {
        const p = await prepareShape(host(), { width: waiting, depth: 1, waiting });
        let count = 0;
        p.setup.engine.bus.on("run.committed", () => {
          count++;
        });
        for (const [i, run] of p.runIds.entries()) {
          await p.handles[i].cancel({ actor: user });
          await p.setup.history.settled(run);
          const state = await p.setup.history.restore(run);
          expect(state.instances.every((s) => s.status === "cancelled")).toBe(true);
        }
        commits.push(count);
      }
      expect(commits[1], `run commits per cancel: ${commits}`).toBe(commits[0]);
    },
    SCENARIO_TIMEOUT,
  );
});
