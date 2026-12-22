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
  overLimits,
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

describe("sweepReport's events (statewalker-fsm#295)", () => {
  const sweep: ScaleSweep = { sizeOf: "entries", target: 100_000, points: [] };
  const at = (entries: number, m: ShapeMeasures): SweepPoint => ({
    dimension: "length",
    size: entries,
    shape: { ...BASE_SHAPE, entries },
    driverMs: 1,
    measures: m,
  });

  it("tables the events a point's run took and the most CPU one of them took", () => {
    const report = sweepReport("length", sweep, [
      at(100_000, { ...measures(10, 57_800), events: 7, eventCpuMs: 9_460 }),
      at(10, measures(1, 5)),
    ]);
    expect(report.markdown).toMatch(/\| events \| event CPU s \|/);
    expect(report.markdown).toMatch(/\| 57\.8 \| 7 \| 9\.5 \|/);
    // A point not spread over events has neither.
    expect(report.markdown).toMatch(/\| 0\.0 \| – \| – \|/);
  });

  it("tables the whole process's CPU beside the isolate's, where the host splits it (statewalker-fsm#510)", () => {
    const report = sweepReport("length", sweep, [
      at(100_000, {
        ...measures(10, 49_400),
        events: 7,
        eventCpuMs: 9_460,
        processCpu: { cpuMs: 79_100, v8CpuMs: 29_400, eventCpuMs: 14_400 },
      }),
      at(10, measures(1, 5)),
    ]);
    expect(report.markdown).toMatch(
      /\| event CPU s \| process CPU s \(V8\) \| process event CPU s \|/,
    );
    expect(report.markdown).toMatch(/\| 7 \| 9\.5 \| 79\.1 \(29\.4\) \| 14\.4 \|/);
    // A host that does not split it has neither.
    expect(report.markdown).toMatch(/\| – \| – \| – \| – \|/);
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

  it("round-trip the host a point runs on, where a runtime has several (statewalker-root#773)", () => {
    const args = { shape: { width: 4, depth: 1 }, host: "run" };
    expect(decodePointArgs(encodePointArgs(args))).toEqual(args);
  });
});

describe("a point over its runtime's limits (statewalker-root#773)", () => {
  const limits = { cpuMs: 30_000, memoryBytes: 128 * 1024 * 1024 };

  it("is workable within them", () => {
    expect(overLimits(measures(10, 29_000), limits)).toBeUndefined();
  });

  it("fails on the CPU time of its request", () => {
    expect(overLimits(measures(10, 31_000), limits)).toEqual({
      kind: "limit",
      message: "CPU 31.0 s over the limit of 30.0 s",
    });
  });

  it("fails on its peak memory", () => {
    // measures(w) peaks at w MiB.
    expect(overLimits(measures(200, 1_000), limits)).toEqual({
      kind: "limit",
      message: "peak memory 200 MB over the limit of 128 MB",
    });
  });

  it("judges a run spread over events by its largest event's CPU, not its total (statewalker-fsm#295)", () => {
    const spread = { ...measures(10, 60_000), events: 7, eventCpuMs: 9_500 };
    expect(overLimits(spread, limits)).toBeUndefined();
    expect(overLimits({ ...spread, eventCpuMs: 31_000 }, limits)).toEqual({
      kind: "limit",
      message: "CPU 31.0 s in one of its 7 events over the limit of 30.0 s",
    });
  });

  it("is workable where the runtime has no limit or the measure is missing", () => {
    expect(overLimits(measures(200, 99_000), {})).toBeUndefined();
    const { cpuMs: _cpu, peakBytes: _peak, ...unmeasured } = measures(200, 99_000);
    expect(overLimits(unmeasured, limits)).toBeUndefined();
  });

  it("is reported as over its limit in the table", () => {
    const sweep: ScaleSweep = { sizeOf: "width", points: [] };
    const failure = overLimits(measures(200, 1_000), limits);
    const report = sweepReport("width", sweep, [
      {
        dimension: "width",
        size: 200,
        shape: BASE_SHAPE,
        driverMs: 1,
        ...(failure ? { failure } : {}),
      },
    ]);
    expect(report.markdown).toContain("over its limit: peak memory 200 MB");
  });

  it("keeps the measures of a point over its limit, and fails the sweep there", () => {
    const sweep: ScaleSweep = { sizeOf: "width", target: 100, points: [] };
    const ok = measures(10, 1_000);
    const over = measures(200, 1_000);
    const failure = overLimits(over, limits);
    const report = sweepReport("width", sweep, [
      { dimension: "width", size: 10, shape: ok.shape, driverMs: 1, measures: ok },
      {
        dimension: "width",
        size: 200,
        shape: over.shape,
        driverMs: 1,
        measures: over,
        ...(failure ? { failure } : {}),
      },
    ]);
    const row = report.markdown.split("\n").find((line) => line.startsWith("| 200 |"));
    expect(row).toContain("| 201 |");
    expect(row).toContain("over its limit: peak memory 200 MB");
    expect(report.firstFailure?.size).toBe(200);
    expect(report.belowTarget).toBe(false);
  });
});
