// The workerd sweep's host at CI size (test/scale/sweep/workerd-point.ts, statewalker-root#773):
// a point runs in each Durable Object kind and is measured from outside workerd (its process's CPU
// time, its isolate's heap over the inspector), one request per event: an object carries one slice
// of a run per event (statewalker-fsm#295). The full sweep: `pnpm scale:sweep:workerd`.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { overLimits } from "../../src/conformance/index.ts";
import { CI_SCALE_SWEEPS, RUNTIME_LIMITS } from "../../src/core/index.ts";
import { type ScaleWorkerd, startScaleWorkerd } from "../scale/sweep/workerd-point.ts";

let workerd: ScaleWorkerd;
beforeAll(async () => {
  workerd = await startScaleWorkerd();
});
afterAll(() => workerd?.dispose());

describe("the workerd sweep's host", () => {
  const [shape] = CI_SCALE_SWEEPS.waiting.points;
  for (const object of ["engine", "run"] as const) {
    it(`runs a point in the ${object} object, measured from outside`, async () => {
      const result = await workerd.run(shape, object);
      if (!("measures" in result)) throw new Error(JSON.stringify(result));
      const m = result.measures;
      expect(m.instances).toBe((shape.width ?? 0) + 1);
      expect(m.answered).toBe(shape.waiting);
      expect(m.cpuMs).toBeGreaterThan(0);
      // Small enough for one event (`SWEEP_SLICE`), measured as one.
      expect(m.events).toBe(1);
      expect(m.eventCpuMs).toBe(m.cpuMs);
      // The isolate's thread is the event's CPU; the whole process, V8's threads included, beside
      // it (statewalker-fsm#510).
      expect(m.processCpu?.cpuMs).toBeGreaterThanOrEqual(m.cpuMs ?? Infinity);
      expect(m.processCpu?.v8CpuMs).toBeGreaterThanOrEqual(0);
      expect(m.processCpu?.eventCpuMs).toBe(m.processCpu?.cpuMs);
      // The isolate's heap, read over its inspector while the point ran.
      expect(m.peakBytes).toBeGreaterThan(1024 * 1024);
      expect(overLimits(m, RUNTIME_LIMITS.workerd)).toBeUndefined();
    });
  }

  for (const object of ["engine", "run"] as const) {
    it(`runs a long point in the ${object} object over several events, each measured`, async () => {
      const shape = CI_SCALE_SWEEPS.length.points[0];
      const result = await workerd.run(shape, object, { slice: { commits: 5, ms: 60_000 } });
      if (!("measures" in result)) throw new Error(JSON.stringify(result));
      const m = result.measures;
      expect(m.entries).toBeGreaterThanOrEqual(shape.entries ?? 0);
      expect(m.events).toBeGreaterThan(2);
      expect(m.eventCpuMs).toBeGreaterThan(0);
      expect(m.eventCpuMs).toBeLessThan(m.cpuMs ?? 0);
      expect(overLimits(m, RUNTIME_LIMITS.workerd)).toBeUndefined();
    });
  }
});
