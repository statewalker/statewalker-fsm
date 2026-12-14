// The workerd sweep's host at CI size (test/scale/sweep/workerd-point.ts, statewalker-root#773):
// a point runs in each Durable Object kind and is measured from outside workerd (its process's CPU
// time, its isolate's heap over the inspector). The full sweep: `pnpm scale:sweep:workerd`.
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
      // The isolate's heap, read over its inspector while the point ran.
      expect(m.peakBytes).toBeGreaterThan(1024 * 1024);
      expect(overLimits(m, RUNTIME_LIMITS.workerd)).toBeUndefined();
    });
  }
});
