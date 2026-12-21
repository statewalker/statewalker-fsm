// A process's time limits in `process.json` (statewalker-fsm#190): `exitTimeout` and its step
// budget (`stepWall`, `stepCpu`), each a whole number of milliseconds or a duration, read through
// one parser (`timeLimitMs`) and one reader of the manifest (`manifestLimits`).
import { describe, expect, it } from "vitest";
import {
  MAX_TIMER_MS,
  manifestLimits,
  manifestProblems,
  timeLimitMs,
  validateLibrary,
} from "../../src/definitions/index.ts";
import { validLibrary, withJson } from "./fixtures.ts";

const manifest = { name: "P", version: 1, description: "P." };
const problemsOf = (limits: Record<string, unknown>) =>
  manifestProblems({ ...manifest, limits }, "P");

describe("timeLimitMs", () => {
  it("reads a whole number of milliseconds or a duration", () => {
    expect(timeLimitMs(500)).toBe(500);
    expect(timeLimitMs("500ms")).toBe(500);
    expect(timeLimitMs("2s")).toBe(2_000);
    expect(timeLimitMs("1m30s")).toBe(90_000);
    expect(timeLimitMs(MAX_TIMER_MS)).toBe(MAX_TIMER_MS);
  });

  it("refuses anything else, and what a timer cannot wait", () => {
    for (const bad of [0, -1, 1.5, Number.NaN, "", "fast", "500", "0s", null, {}, "25d"]) {
      expect(timeLimitMs(bad), JSON.stringify(bad)).toBeUndefined();
    }
    expect(timeLimitMs(MAX_TIMER_MS + 1)).toBeUndefined();
  });
});

describe("the manifest's time limits", () => {
  it("take a whole number of milliseconds or a duration", () => {
    expect(problemsOf({ exitTimeout: 500, stepWall: 200, stepCpu: 50 })).toEqual([]);
    expect(problemsOf({ exitTimeout: "30s", stepWall: "2s", stepCpu: "100ms" })).toEqual([]);
  });

  it("refuse a bad value, naming the limit", () => {
    const hint = "must be a whole number of milliseconds or a duration (like 30s, 5m, 1h30m)";
    expect(problemsOf({ stepWall: "fast" })).toEqual([
      `limit stepWall ${hint}, up to about 24 days (${MAX_TIMER_MS} ms)`,
    ]);
    expect(problemsOf({ stepCpu: 0, exitTimeout: 1.5 })).toEqual([
      `limit stepCpu ${hint}, up to about 24 days (${MAX_TIMER_MS} ms)`,
      `limit exitTimeout ${hint}, up to about 24 days (${MAX_TIMER_MS} ms)`,
    ]);
    // The counts stay whole numbers.
    expect(problemsOf({ concurrency: "2s" })).toEqual([
      "limit concurrency must be a positive integer",
    ]);
  });

  it("are read as milliseconds by the manifest's reader", () => {
    expect(
      manifestLimits({
        ...manifest,
        limits: { concurrency: 2, exitTimeout: "30s", stepWall: 200, stepCpu: "100ms" },
      }),
    ).toEqual({ concurrency: 2, exitTimeout: 30_000, stepWall: 200, stepCpu: 100 });
    expect(manifestLimits({ limits: undefined })).toEqual({});
  });

  it("are reported by validate (F1)", () => {
    const files = withJson(validLibrary(), "Check/process.json", (m) => {
      m.limits = { stepCpu: "a lot" };
    });
    const issues = validateLibrary(files).issues.filter((i) => i.severity === "error");
    expect(issues.map((i) => [i.rule, i.message])).toEqual([
      ["F1", expect.stringMatching(/^limit stepCpu must be a whole number of milliseconds/)],
    ]);
  });
});
