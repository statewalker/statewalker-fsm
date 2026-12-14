// A test the time budget retries starts from a clean state in workerd
// (statewalker/statewalker-fsm#252): its scenario's Durable Object is the attempt's own, not the
// first attempt's, whose storage already holds its run.
import { afterAll, beforeAll, describe, it } from "vitest";
import { testAttempt } from "../../../../vitest.test-budget.attempt.ts";
import { scenarios } from "../../src/conformance/index.ts";
import { expectPassed, type Outcome, startWorkerd, type Workerd } from "./harness.ts";

let workerd: Workerd;
beforeAll(async () => {
  workerd = await startWorkerd();
});
afterAll(() => workerd?.dispose());

describe("a retried test in workerd", () => {
  it("runs its scenario again on storage of its own", { retry: 1 }, async () => {
    // A scenario with a fixed run id: run twice on the same storage, it finds its run taken.
    const scenario = scenarios.find((s) => s.name.startsWith("agents: without an adapter"));
    if (!scenario) throw new Error("the scenario is gone: pick another with a fixed run id");
    expectPassed(
      await workerd.call<Outcome>("/scenario", { suite: "scenario", test: scenario.name }),
    );
    // The first attempt stands for one over the time limit: the test runs again.
    if (testAttempt() === 0) throw new Error("the first attempt fails: the test runs again");
  });
});
