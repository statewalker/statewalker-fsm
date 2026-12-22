// The runs a host opens over its events (statewalker-fsm#522): what came of each open is reported
// once they all were tried, and a run that failed to open is warned of, as a host's start does.
import { describe, expect, it, vi } from "vitest";
import { type Actor, RunLockedError } from "../../src/core/index.ts";
import { type EngineApi, resumeLater, warnNotResumed } from "../../src/debug/index.ts";

const me: Actor = { kind: "person", id: "me" };

/** An API whose index shows `runs` running, none live; `open` throws `fails[run]` if given. */
function apiOf(runs: string[], fails: Record<string, unknown>): EngineApi {
  return {
    runs: async () => runs.map((run) => ({ run, live: false })),
    open: async (_actor: Actor, run: string) => {
      if (fails[run]) throw fails[run];
      return { run, live: true };
    },
  } as unknown as EngineApi;
}

describe("resumeLater", () => {
  it("reports each open's outcome, and a failed one is warned of", async () => {
    const broken = new Error("broken history");
    const api = apiOf(["a", "b", "c"], { b: new RunLockedError("b"), c: broken });
    const later = await resumeLater(api, me, () => undefined);
    const resumed = await later.start();
    expect(resumed).toEqual({
      opened: ["a"],
      locked: ["b"],
      failed: [{ run: "c", error: broken }],
    });
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      warnNotResumed(resumed);
      expect(warn).toHaveBeenCalledWith("run c was not resumed", broken);
      expect(warn).toHaveBeenCalledTimes(1);
    } finally {
      warn.mockRestore();
    }
  });
});
