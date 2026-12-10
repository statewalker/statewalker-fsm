// The replay-everything mode from outside the package (statewalker-root#698): a host's runner
// turns it on with `runScenario(…, { replay: true })`; a scenario's own test turns it on with
// `replayEverything()` in its host.
import {
  NonIdempotentError,
  replayEverything,
  runScenario,
  type Scenario,
  type ScenarioHost,
  setup,
  user,
} from "@statewalker/fsm-process.core/conformance";
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import { apiSetup } from "../src/conformance/api-scenarios.ts";
import { replayControls, replayLibrary } from "../src/conformance/replay-scenarios.ts";
import { filesRunStore } from "../src/core/index.ts";
import { nodeBundler } from "../src/node/index.ts";

const host = (): ScenarioHost => ({
  bundler: nodeBundler(),
  runStore: () => filesRunStore(new MemFilesApi()),
});

/** A scenario that starts `P` of `replayLibrary(work)` and waits until it rests. */
const scenarioOf = (work: string[]): Scenario => ({
  name: "P",
  replay: true,
  async run(h) {
    const s = await setup(h, replayLibrary(work));
    await s.engine.start({ process: s.hashes.get("P") as string, actor: user, runId: "r1" });
    await s.history.settled("r1");
  },
});

describe("runScenario in the replay-everything mode", () => {
  it("passes idempotent process code", async () => {
    await runScenario(scenarioOf([`ctx.variables.entries = 1;`]), host(), { replay: true });
  });

  it("fails a handler that counts its runs, naming what changed", async () => {
    const counting = scenarioOf([`ctx.variables.entries = (ctx.variables.entries ?? 0) + 1;`]);
    await runScenario(counting, host());
    const failed = runScenario(counting, host(), { replay: true });
    await expect(failed).rejects.toThrow(NonIdempotentError);
    await expect(failed).rejects.toThrow(/"entries": 1[\s\S]*"entries": 2/);
  });

  it("fails a scenario that runs no checkpoint through its setup", async () => {
    const none: Scenario = { name: "none", replay: true, async run() {} };
    await expect(runScenario(none, host(), { replay: true })).rejects.toThrow(
      /checked no checkpoint/,
    );
  });

  it("checks every engine of the scenario, the ones made by another() too", async () => {
    const replay = replayEverything();
    const s = await setup({ ...host(), replay }, replayLibrary([]));
    const other = s.another();
    await other.engine.start({ process: s.hashes.get("P") as string, actor: user, runId: "r2" });
    await other.history.settled("r2");
    expect(replay.checks).toBeGreaterThan(0);
    replay.verify();
  });

  it("checks the engines of apiSetup through the checking loader too", async () => {
    // A trigger with hidden memory: only the checking loader (two evaluations in a row) sees it.
    const { work, refusedUnless: _r, ...code } = replayControls["a trigger with hidden memory"];
    const replay = replayEverything();
    const s = await apiSetup({ ...host(), replay }, replayLibrary(work, code));
    const alice = { kind: "person", id: "alice" } as const;
    await s.api.publish(alice, s.bundles);
    await s.api.start(alice, { process: "P", runId: "r1" });
    await s.history.settled("r1");
    expect(replay.failures[0]).toBeInstanceOf(NonIdempotentError);
    expect(String(replay.failures[0])).toMatch(/the trigger of P\/Work answers/);
  });
});
