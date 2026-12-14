// How a sweep's cost grows with its size (src/conformance/scale-growth.ts, statewalker-root#771).
import { describe, expect, it } from "vitest";
import { growth, LINEAR_EXPONENT } from "../src/conformance/index.ts";

describe("growth", () => {
  it("calls a cost that doubles with the size linear, exponent 1 at every step", () => {
    const g = growth([
      { size: 1_000, cost: 10 },
      { size: 10_000, cost: 100 },
      { size: 100_000, cost: 1_000 },
    ]);
    expect(g.verdict).toBe("linear");
    expect(g.steps.map((s) => s.exponent)).toEqual([1, 1]);
    expect(g.bendsAt).toBeUndefined();
  });

  it("names the first size where the cost grows faster than linear", () => {
    const g = growth([
      { size: 1_000, cost: 10 },
      { size: 10_000, cost: 100 },
      // 10x the size, 100x the cost: quadratic.
      { size: 100_000, cost: 10_000 },
    ]);
    expect(g.verdict).toBe("superlinear");
    expect(g.bendsAt).toBe(100_000);
    expect(g.steps[1].exponent).toBeCloseTo(2);
  });

  it("tolerates noise up to LINEAR_EXPONENT", () => {
    const k = LINEAR_EXPONENT - 0.01;
    const g = growth([
      { size: 10, cost: 1 },
      { size: 100, cost: 10 ** k },
    ]);
    expect(g.verdict).toBe("linear");
  });

  it("sorts the points by size and skips the ones that failed or cost nothing", () => {
    const g = growth([
      { size: 100, cost: 20 },
      { size: 10, cost: 2 },
      { size: 1_000, cost: undefined },
      { size: 1, cost: 0 },
    ]);
    expect(g.steps).toEqual([{ from: 10, to: 100, exponent: 1 }]);
    expect(g.verdict).toBe("linear");
  });

  it("has no verdict with fewer than two points", () => {
    expect(growth([{ size: 10, cost: 1 }]).verdict).toBe("unknown");
  });
});
