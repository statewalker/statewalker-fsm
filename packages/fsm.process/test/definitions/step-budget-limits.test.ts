// A process's step budget in `process.json` (statewalker-fsm#190): `limits.stepWallMs` and
// `limits.stepCpuMs`, whole numbers of milliseconds like every other limit, read through the one
// reader of the manifest's limits (`manifestLimits`).
import { describe, expect, it } from "vitest";
import { manifestLimits, manifestProblems, validateLibrary } from "../../src/definitions/index.ts";
import { validLibrary, withJson } from "./fixtures.ts";

const manifest = { name: "P", version: 1, description: "P." };
const problemsOf = (limits: Record<string, unknown>) =>
  manifestProblems({ ...manifest, limits }, "P");

describe("the manifest's step budget", () => {
  it("is whole numbers of milliseconds", () => {
    expect(problemsOf({ stepWallMs: 200, stepCpuMs: 50 })).toEqual([]);
  });

  it("refuses anything that is not a positive whole number, durations too", () => {
    expect(problemsOf({ stepWallMs: "200ms", stepCpuMs: 0 })).toEqual([
      "limit stepWallMs must be a positive integer",
      "limit stepCpuMs must be a positive integer",
    ]);
    expect(problemsOf({ stepCpuMs: 1.5 })).toEqual(["limit stepCpuMs must be a positive integer"]);
    // exitTimeout keeps its form: milliseconds only.
    expect(problemsOf({ exitTimeout: "30s" })).toEqual([
      "limit exitTimeout must be a positive integer",
    ]);
  });

  it("is read by the manifest's reader, which drops what it cannot read", () => {
    expect(
      manifestLimits({
        limits: { concurrency: 2, exitTimeout: 500, stepWallMs: 200, stepCpuMs: 50 },
      }),
    ).toEqual({ concurrency: 2, exitTimeout: 500, stepWallMs: 200, stepCpuMs: 50 });
    expect(manifestLimits({ limits: { stepWallMs: "2s" } as never })).toEqual({});
    expect(manifestLimits({ limits: undefined })).toEqual({});
  });

  it("is reported by validate (F1)", () => {
    const files = withJson(validLibrary(), "Check/process.json", (m) => {
      m.limits = { stepCpuMs: "a lot" };
    });
    const issues = validateLibrary(files).issues.filter((i) => i.severity === "error");
    expect(issues.map((i) => [i.rule, i.message])).toEqual([
      ["F1", "limit stepCpuMs must be a positive integer"],
    ]);
  });
});
