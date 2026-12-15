// Every engine scenario in workerd (Miniflare), each in its own Durable Object, the scale scenarios
// at the CI size (`CI_SCALE`, core/budgets.ts): processes load through the Worker Loader.
import { afterAll, beforeAll, describe, it } from "vitest";
import { scenarios } from "../../src/conformance/index.ts";
import { expectPassed, type Outcome, startWorkerd, type Workerd } from "./harness.ts";

let workerd: Workerd;
beforeAll(async () => {
  workerd = await startWorkerd();
});
afterAll(() => workerd?.dispose());

describe("engine scenarios in workerd", () => {
  for (const scenario of scenarios) {
    it(scenario.name, async () => {
      expectPassed(
        await workerd.call<Outcome>("/scenario", { suite: "scenario", test: scenario.name }),
      );
    });
  }
});

describe("engine scenarios in workerd, in the replay-everything mode", () => {
  for (const scenario of scenarios.filter((s) => s.replay)) {
    it(scenario.name, async () => {
      expectPassed(
        await workerd.call<Outcome>("/scenario", { suite: "replay", test: scenario.name }),
      );
    });
  }
});
