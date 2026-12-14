// The sweeps' sizes (core/budgets.ts, statewalker-root#771): defined once, 10x past the targets
// on demand, small in CI.
import { describe, expect, it } from "vitest";
import {
  BASE_SHAPE,
  CI_SCALE_OPERATION_SWEEPS,
  CI_SCALE_SWEEPS,
  SCALE_OPERATION_SWEEPS,
  SCALE_SWEEPS,
  SCALE_TARGETS,
  type ScaleShape,
  sizeOf,
  subProcessesOf,
} from "../src/core/index.ts";

const shape = (over: Partial<ScaleShape>): ScaleShape => ({ ...BASE_SHAPE, ...over });

describe("subProcessesOf", () => {
  it("counts every level of a tree: width + width^2 + ... + width^depth", () => {
    expect(subProcessesOf({ width: 10, depth: 4 })).toBe(11_110);
    expect(subProcessesOf({ width: 1, depth: 100 })).toBe(100);
    expect(subProcessesOf({ width: 1_000, depth: 1 })).toBe(1_000);
    expect(subProcessesOf({ width: 5, depth: 0 })).toBe(0);
  });
});

describe("the sweeps", () => {
  it("go 10x past each Node target", () => {
    for (const [name, sweep] of Object.entries(SCALE_SWEEPS)) {
      if (sweep.target === undefined) continue;
      const largest = Math.max(...sweep.points.map((p) => sizeOf(shape(p), sweep.sizeOf)));
      expect(largest, name).toBeGreaterThanOrEqual(sweep.target * 10);
    }
  });

  it("sweep the trees of the ticket: 10 x 4", () => {
    expect(SCALE_SWEEPS.tree.points).toContainEqual({ width: 10, depth: 4 });
  });

  it("cover the same dimensions in CI, at two growing sizes each", () => {
    expect(Object.keys(CI_SCALE_SWEEPS).sort()).toEqual(Object.keys(SCALE_SWEEPS).sort());
    for (const [name, sweep] of Object.entries(CI_SCALE_SWEEPS)) {
      const sizes = sweep.points.map((p) => sizeOf(shape(p), sweep.sizeOf));
      expect(sizes.length, name).toBeGreaterThanOrEqual(2);
      expect(sizes[1], name).toBeGreaterThan(sizes[0]);
      // Small: no CI point holds more than a hundred instances or a few thousand entries.
      for (const p of sweep.points) {
        const s = shape(p);
        expect(subProcessesOf(s) * s.runs, name).toBeLessThanOrEqual(100);
        expect(s.entries * s.runs, name).toBeLessThanOrEqual(2_000);
      }
    }
  });
});

describe("the operation sweeps (statewalker-root#772)", () => {
  it("cover every operation of the ticket, on Node and in CI", () => {
    const operations = (sweeps: typeof SCALE_OPERATION_SWEEPS) =>
      Object.values(sweeps)
        .flatMap((s) => s.operations)
        .sort();
    const all = [
      "archive",
      "cancel",
      "migrate",
      "page",
      "reload",
      "restart",
      "restore",
      "terminate",
    ];
    expect(operations(SCALE_OPERATION_SWEEPS)).toEqual(all);
    expect(operations(CI_SCALE_OPERATION_SWEEPS)).toEqual(all);
    expect(Object.keys(CI_SCALE_OPERATION_SWEEPS).sort()).toEqual(
      Object.keys(SCALE_OPERATION_SWEEPS).sort(),
    );
  });

  it("go 10x past each Node target", () => {
    for (const [name, sweep] of Object.entries(SCALE_OPERATION_SWEEPS)) {
      expect(sweep.target, name).toBeDefined();
      const sizes = sweep.points.map((p) => sizeOf(shape(p), sweep.sizeOf));
      // A point at the target: a 10-wide tree has 11,110 sub-processes at depth 4.
      const target = sweep.target ?? 0;
      expect(
        sizes.some((size) => size >= target && size <= target * 1.2),
        name,
      ).toBe(true);
      expect(Math.max(...sizes), name).toBeGreaterThanOrEqual((sweep.target ?? 0) * 10);
    }
  });

  it("measure the ticket's sizes: 10,000 sub-processes, 1M entries, 1,000 runs", () => {
    expect(SCALE_OPERATION_SWEEPS.reload.target).toBe(SCALE_TARGETS.node.subProcesses);
    expect(SCALE_OPERATION_SWEEPS.terminate.target).toBe(SCALE_TARGETS.node.subProcesses);
    expect(SCALE_OPERATION_SWEEPS.history.target).toBe(SCALE_TARGETS.node.entries);
    expect(SCALE_OPERATION_SWEEPS.migrate.target).toBe(SCALE_TARGETS.node.runs);
  });

  it("stay small in CI: two growing sizes, a few dozen instances, a few thousand entries", () => {
    for (const [name, sweep] of Object.entries(CI_SCALE_OPERATION_SWEEPS)) {
      const sizes = sweep.points.map((p) => sizeOf(shape(p), sweep.sizeOf));
      expect(sizes.length, name).toBeGreaterThanOrEqual(2);
      expect(sizes[1], name).toBeGreaterThan(sizes[0]);
      for (const p of sweep.points) {
        const s = shape(p);
        expect((subProcessesOf(s) + 1) * s.runs, name).toBeLessThanOrEqual(40);
        expect(s.entries * s.runs, name).toBeLessThanOrEqual(2_000);
      }
    }
  });
});
