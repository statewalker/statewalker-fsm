// The timeouts of the conformance scenarios as Vitest tests (test/scenario-timeouts.ts).
import { describe, expect, it } from "vitest";
import { scenarios } from "../src/conformance/index.ts";
import { REPLAY_TIMEOUT, SCENARIO_TIMEOUT, timeoutOf } from "./scenario-timeouts.ts";

describe("scenario timeouts", () => {
  it("leave room for a slow runner's stall: a 50 ms scenario took 5.2 s on CI (statewalker-fsm#196)", () => {
    for (const scenario of scenarios) {
      expect(timeoutOf(scenario), scenario.name).toBeGreaterThanOrEqual(30_000);
    }
    expect(REPLAY_TIMEOUT).toBeGreaterThanOrEqual(30_000);
  });

  it("give the scale scenarios no more room than any other: CI runs them at CI_SCALE (statewalker-root#771)", () => {
    const scale = scenarios.filter((s) => s.name.startsWith("scale:"));
    expect(scale.length).toBeGreaterThan(0);
    for (const scenario of scale) expect(timeoutOf(scenario)).toBe(SCENARIO_TIMEOUT);
  });
});
