// The sweep's report (src/conformance/scale-report.ts, statewalker-root#771): the one line a
// point's process prints, and the table per dimension.
import { describe, expect, it } from "vitest";
import {
  decodePointArgs,
  decodePointResult,
  encodePointArgs,
  encodePointResult,
  newScaleWork,
  type OperationMeasure,
  type OperationsMeasures,
  operationsReport,
  type ShapeMeasures,
  type SweepPoint,
  sweepReport,
} from "../src/conformance/index.ts";
import { BASE_SHAPE, type ScaleOperationSweep, type ScaleSweep } from "../src/core/index.ts";

const measures = (width: number, cpuMs: number): ShapeMeasures => ({
  shape: { ...BASE_SHAPE, width, depth: 1 },
  runs: 1,
  instances: width + 1,
  entries: 10 * width,
  answered: 0,
  buildMs: 1,
  wallMs: cpuMs,
  cpuMs,
  peakBytes: 1024 * 1024 * width,
  reloadMs: 1,
  firstPageMs: 1,
  phasesMs: { start: 1, reload: 1, answers: 1, loop: 1 },
  work: { ...newScaleWork(), writes: 10 * width, bytesWritten: 100 * width },
});

describe("the point result line", () => {
  it("round-trips through the process's output, among other lines", () => {
    const result = { measures: measures(10, 5) };
    const out = `some log\n${encodePointResult(result)}\nmore log\n`;
    expect(decodePointResult(out)).toEqual(result);
  });

  it("is undefined when the process printed none (it crashed)", () => {
    expect(decodePointResult("FATAL ERROR: heap out of memory\n")).toBeUndefined();
  });
});

describe("sweepReport", () => {
  const sweep: ScaleSweep = {
    sizeOf: "subProcesses",
    target: 1_000,
    points: [{ width: 100 }, { width: 1_000 }, { width: 10_000 }],
  };
  const point = (width: number, over: Partial<SweepPoint>): SweepPoint => ({
    dimension: "width",
    size: width,
    shape: { ...BASE_SHAPE, width, depth: 1 },
    driverMs: 1,
    ...over,
  });

  it("tables each point, says how each cost grows, and names what failed first", () => {
    const report = sweepReport("width", sweep, [
      point(100, { measures: measures(100, 100) }),
      point(1_000, { measures: measures(1_000, 10_000) }),
      point(10_000, { failure: { kind: "oom", message: "heap out of memory" } }),
    ]);
    expect(report.markdown).toMatch(/^### width/m);
    expect(report.markdown).toMatch(/\| 1,000 \|/);
    expect(report.markdown).toMatch(/out of memory/);
    expect(report.growth.cpu.verdict).toBe("superlinear");
    expect(report.growth.cpu.bendsAt).toBe(1_000);
    expect(report.growth["store calls"].verdict).toBe("linear");
    expect(report.firstFailure?.size).toBe(10_000);
    expect(report.belowTarget).toBe(false);
  });

  it("flags a failure at or below the target", () => {
    const report = sweepReport("width", sweep, [
      point(100, { measures: measures(100, 100) }),
      point(1_000, { failure: { kind: "timeout", message: "killed after 60 s" } }),
    ]);
    expect(report.belowTarget).toBe(true);
    expect(report.markdown).toMatch(/below its target/);
  });
});

describe("operationsReport (statewalker-root#772)", () => {
  const sweep: ScaleOperationSweep = {
    operations: ["page", "restore"],
    sizeOf: "entries",
    target: 1_000,
    points: [{ entries: 100 }, { entries: 1_000 }, { entries: 10_000 }],
  };
  const op = (wallMs: number, reads: number): OperationMeasure => ({
    wallMs,
    cpuMs: wallMs,
    work: { ...newScaleWork(), reads, bytesRead: 10 * reads },
    details: { firstMs: 1 },
  });
  const measured = (entries: number, restoreMs: number): OperationsMeasures => ({
    shape: { ...BASE_SHAPE, entries },
    runs: 1,
    instances: 1,
    entries,
    buildMs: 1,
    prepareMs: entries,
    peakBytes: 1024 * entries,
    operations: { page: op(entries / 10, entries), restore: op(restoreMs, entries) },
  });
  const point = (entries: number, over: Partial<SweepPoint>): SweepPoint => ({
    dimension: "history",
    size: entries,
    shape: { ...BASE_SHAPE, entries },
    driverMs: 1,
    ...over,
  });

  it("round-trips a point's operations through the result line", () => {
    const result = { operations: measured(100, 1) };
    expect(decodePointResult(`x\n${encodePointResult(result)}\n`)).toEqual(result);
  });

  it("tables each operation per point, says how each grows, names the first failure", () => {
    const report = operationsReport("history", sweep, [
      point(100, { operations: measured(100, 1) }),
      point(1_000, { operations: measured(1_000, 100) }),
      point(10_000, { failure: { kind: "timeout", message: "killed after 60 s" } }),
    ]);
    expect(report.markdown).toMatch(/^### history: page, restore/m);
    expect(report.markdown).toMatch(/^#### page/m);
    expect(report.markdown).toMatch(/^#### restore/m);
    expect(report.markdown).toMatch(/firstMs/);
    expect(report.markdown).toMatch(/timed out/);
    expect(report.growth.page.wall.verdict).toBe("linear");
    expect(report.growth.restore.wall.verdict).toBe("superlinear");
    expect(report.growth.restore["store calls"].verdict).toBe("linear");
    expect(report.firstFailure?.size).toBe(10_000);
    expect(report.belowTarget).toBe(false);
  });

  it("flags a failure at or below the target", () => {
    const report = operationsReport("history", sweep, [
      point(100, { operations: measured(100, 1) }),
      point(1_000, { failure: { kind: "oom", message: "heap of 4096 MiB" } }),
    ]);
    expect(report.belowTarget).toBe(true);
    expect(report.markdown).toMatch(/below its target/);
  });
});

describe("the point's arguments", () => {
  it("round-trip a shape alone, and a shape with its operations", () => {
    const alone = { shape: { width: 10, depth: 2 } };
    expect(decodePointArgs(encodePointArgs(alone))).toEqual(alone);
    const ops = { shape: { entries: 100 }, operations: ["page", "restore"] as const };
    expect(decodePointArgs(encodePointArgs(ops))).toEqual({
      ...ops,
      operations: ["page", "restore"],
    });
  });
});
