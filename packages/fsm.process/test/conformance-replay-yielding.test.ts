// statewalker-fsm#476: on a run store whose calls yield to the event loop, the replay-everything
// mode of "cancel: past the grace period, the run is terminated" reloaded a head commit whose
// tree it did not have (UnknownLayoutError: run r1 has layout undefined). Its copy of the store
// was listed while the terminate's commit, out of the engine's gate, was being written: the copy
// held the new head without the objects written after their folder was listed. The copy is now
// taken between the history's commits (History.betweenCommits).
import { runScenario, scenarios } from "@statewalker/fsm.process/conformance";
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, it } from "vitest";
import { CI_SCALE, filesRunStore } from "../src/core/index.ts";
import { nodeBundler } from "../src/node/index.ts";
import { yielding } from "./yielding-files.ts";

/** Runs of the scenario: it failed in most runs before the fix, every run on this store. */
const RUNS = 20;
const scenario = scenarios.find(
  (s) => s.name === "cancel: past the grace period, the run is terminated",
);

describe("the replay-everything mode on a run store whose calls yield (#476)", () => {
  for (let i = 0; i < RUNS; i++) {
    it(`cancel past the grace period, replayed: run ${i + 1}`, async () => {
      if (!scenario) throw new Error("no such scenario");
      await runScenario(
        scenario,
        {
          bundler: nodeBundler(),
          runStore: () => filesRunStore(yielding(new MemFilesApi())),
          scale: CI_SCALE,
        },
        { replay: true },
      );
    }, 60_000);
  }
});
