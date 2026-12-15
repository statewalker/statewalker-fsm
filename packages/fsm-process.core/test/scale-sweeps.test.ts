// The sweeps' sizes (core/budgets.ts, statewalker-root#771): defined once, 10x past the targets
// on demand, small in CI.
import { describe, expect, it } from "vitest";
import {
  BASE_SHAPE,
  CI_SCALE_OPERATION_SWEEPS,
  CI_SCALE_SWEEPS,
  RUNTIME_SCALE_SWEEPS,
  SCALE_LIMITS,
  SCALE_OPERATION_SWEEPS,
  SCALE_SWEEPS,
  SCALE_TARGETS,
  type ScaleRuntime,
  type ScaleShape,
  scaleSweepsTo,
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

describe("the sweeps per runtime (statewalker-root#773)", () => {
  const runtimes = Object.keys(SCALE_TARGETS) as ScaleRuntime[];

  it("are the Node sweeps on Node, unchanged", () => {
    expect(RUNTIME_SCALE_SWEEPS.node).toBe(SCALE_SWEEPS);
    expect(SCALE_SWEEPS.width.points.map((p) => p.width)).toEqual([
      1_000, 3_000, 10_000, 30_000, 100_000,
    ]);
    expect(SCALE_SWEEPS.depth.points.map((p) => p.depth)).toEqual([10, 30, 100, 300, 1_000]);
    expect(SCALE_SWEEPS.tree.points.map((p) => p.depth)).toEqual([2, 3, 4, 5]);
    expect(SCALE_SWEEPS.length.points.map((p) => p.entries)).toEqual([
      100_000, 300_000, 1_000_000, 3_000_000, 10_000_000,
    ]);
    expect(SCALE_SWEEPS.runs.points.map((p) => p.runs)).toEqual([10, 100, 1_000, 3_000, 10_000]);
    expect(SCALE_SWEEPS.waiting.points.map((p) => p.waiting)).toEqual([100, 1_000, 10_000]);
    expect(SCALE_SWEEPS.files.points.map((p) => p.files)).toEqual([1_000, 10_000, 100_000]);
  });

  it("go 10x past each runtime's own targets, and no further than the next step", () => {
    for (const runtime of runtimes) {
      const sweeps = RUNTIME_SCALE_SWEEPS[runtime];
      expect(Object.keys(sweeps).sort(), runtime).toEqual(Object.keys(SCALE_SWEEPS).sort());
      for (const [name, sweep] of Object.entries(sweeps)) {
        const target = sweep.target;
        if (target === undefined) continue;
        const sizes = sweep.points.map((p) => sizeOf(shape(p), sweep.sizeOf));
        // A point at the target (a tree's levels reach it within 12%).
        const at = sizes.filter((size) => size >= target && size <= target * 1.12);
        expect(at, `${runtime} ${name}: ${sizes}`).toHaveLength(1);
        expect(Math.max(...sizes), `${runtime} ${name}`).toBeGreaterThanOrEqual(target * 10);
        expect(Math.max(...sizes), `${runtime} ${name}`).toBeLessThan(target * 100);
      }
    }
  });

  it("take each runtime's targets", () => {
    const browser = RUNTIME_SCALE_SWEEPS.browser;
    expect(browser.width.target).toBe(SCALE_TARGETS.browser.subProcesses);
    expect(browser.length.target).toBe(SCALE_TARGETS.browser.entries);
    expect(browser.runs.target).toBe(SCALE_TARGETS.browser.runs);
    expect(browser.depth.target).toBe(SCALE_TARGETS.browser.depth);
    expect(browser.tree.points.map((p) => p.depth)).toEqual([2, 3, 4]);
    expect(scaleSweepsTo(SCALE_TARGETS.workerd)).toEqual(RUNTIME_SCALE_SWEEPS.workerd);
  });
});

describe("the limits found per runtime (statewalker-root#773)", () => {
  const issue = /^statewalker\/[\w.-]+#\d+$/;

  it("meet each target, or name the ticket of the gap", () => {
    for (const [runtime, hosts] of Object.entries(SCALE_LIMITS)) {
      const sweeps = RUNTIME_SCALE_SWEEPS[runtime as ScaleRuntime];
      for (const [host, found] of Object.entries(hosts ?? {})) {
        expect(found.measured, `${runtime} ${host}`).toMatch(/\S/);
        for (const [dimension, limit] of Object.entries(found.limits)) {
          const target = sweeps[dimension as keyof typeof sweeps].target;
          const where = `${runtime} ${host} ${dimension}`;
          if (limit.gap !== undefined) expect(limit.gap, where).toMatch(issue);
          if (target !== undefined && limit.workable < target) {
            expect(limit.gap, `${where}: ${limit.workable} < ${target}`).toMatch(issue);
          }
          if (limit.failsAt !== undefined) {
            expect(limit.failsAt, where).toBeGreaterThan(limit.workable);
          }
        }
      }
    }
  });

  it("cover every dimension with a target in the browser, all targets met", () => {
    const browser = SCALE_LIMITS.browser?.browser;
    for (const dimension of ["width", "tree", "depth", "length", "runs"] as const) {
      const limit = browser?.limits[dimension];
      expect(limit, dimension).toBeDefined();
      expect(limit?.gap, dimension).toBeUndefined();
    }
  });

  it("cover every dimension with a target on workerd, for both Durable Objects", () => {
    const workerd = SCALE_LIMITS.workerd ?? {};
    expect(Object.keys(workerd).sort()).toEqual(["EngineObject", "RunObject"]);
    for (const dimension of ["width", "tree", "depth", "length", "runs"] as const) {
      expect(workerd.EngineObject?.limits[dimension], dimension).toBeDefined();
    }
  });

  it("meet every target on workerd, measured per event (statewalker-fsm#295)", () => {
    for (const [host, found] of Object.entries(SCALE_LIMITS.workerd ?? {})) {
      for (const [dimension, limit] of Object.entries(found.limits)) {
        expect(limit.gap, `${host} ${dimension}`).toBeUndefined();
      }
    }
  });
});
