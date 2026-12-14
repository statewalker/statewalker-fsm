// The sweep's report (src/conformance/scale-report.ts, statewalker-root#771): the one line a
// point's process prints, and the table per dimension.
import { describe, expect, it } from "vitest";
import {
  decodePointResult,
  encodePointResult,
  newScaleWork,
  type ShapeMeasures,
  type SweepPoint,
  sweepReport,
} from "../src/conformance/index.ts";
import { BASE_SHAPE, type ScaleSweep } from "../src/core/index.ts";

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
