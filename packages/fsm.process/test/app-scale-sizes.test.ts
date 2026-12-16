import { describe, expect, it } from "vitest";
import {
  APP_SCALE,
  APP_SCALE_BUDGETS,
  CI_APP_SCALE,
  SCALE_TARGETS,
  subProcessesOf,
} from "../src/core/budgets.ts";

const full = (shape: { width?: number; depth?: number }) =>
  subProcessesOf({ width: shape.width ?? 1, depth: shape.depth ?? 0 });

describe("the apps' scale sizes (statewalker-root#774)", () => {
  it("reach each runtime's targets", () => {
    for (const runtime of ["node", "browser", "workerd"] as const) {
      const target = SCALE_TARGETS[runtime];
      const sizes = APP_SCALE[runtime];
      expect(sizes.runs.runs).toBe(10 * target.runs);
      expect(full(sizes.tree)).toBeGreaterThanOrEqual(target.subProcesses);
      expect(sizes.history.entries).toBe(target.entries);
    }
    // The ticket's numbers, on Node.
    expect(APP_SCALE.node.runs.runs).toBe(10_000);
    expect(APP_SCALE.node.history.entries).toBe(1_000_000);
  });

  it("are small in CI, the same on every runtime", () => {
    expect(CI_APP_SCALE.runs.runs).toBeLessThanOrEqual(20);
    expect(full(CI_APP_SCALE.tree)).toBeLessThanOrEqual(20);
    expect(CI_APP_SCALE.history.entries).toBeLessThanOrEqual(1_000);
  });

  it("have a budget for each measure", () => {
    expect(Object.keys(APP_SCALE_BUDGETS).sort()).toEqual(
      ["firstRenderMs", "heapBytes", "interactionMs"].sort(),
    );
  });
});
