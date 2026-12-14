// The conformance suite in Chromium: every engine scenario, bundled by esbuild-wasm, on an
// in-memory run store, scale scenarios at the CI size (`CI_SCALE`, core/budgets.ts). New scenarios join by being exported from the conformance entry.
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import * as esbuild from "esbuild-wasm";
import wasmURL from "esbuild-wasm/esbuild.wasm?url";
import { beforeAll, describe, expect, it } from "vitest";
import { webWorkerLoader } from "../../src/adapters/browser/index.ts";
import {
  clockSuite,
  runScenario,
  type ScenarioHost,
  scenarios,
} from "../../src/conformance/index.ts";
import { CI_SCALE, filesRunStore, systemClock } from "../../src/core/index.ts";
import { esbuildBundler } from "../../src/definitions/index.ts";
import { inWorker } from "./opfs-util.ts";

/** The isolating loader of the budget scenarios: Web Workers, wall time only (statewalker-fsm#115). */
const budgetLoader: ScenarioHost["budgetLoader"] = (bundles, budget) =>
  webWorkerLoader({ source: async (hash) => bundles.get(hash), budget });

beforeAll(() => esbuild.initialize({ wasmURL, worker: true }));

describe("conformance suite in the browser, in-memory run store", () => {
  for (const scenario of scenarios) {
    it(scenario.name, () =>
      scenario.run({
        bundler: esbuildBundler(esbuild),
        runStore: () => filesRunStore(new MemFilesApi()),
        scale: CI_SCALE,
        budgetLoader,
      }),
    );
  }
});

describe("conformance suite in the browser, in the replay-everything mode", () => {
  for (const scenario of scenarios.filter((s) => s.replay)) {
    it(scenario.name, () =>
      runScenario(
        scenario,
        {
          bundler: esbuildBundler(esbuild),
          runStore: () => filesRunStore(new MemFilesApi()),
          scale: CI_SCALE,
          budgetLoader,
        },
        { replay: true },
      ),
    );
  }
});

describe("conformance suite in a Worker, OPFS run store (as the browser host runs it)", () => {
  let results: Map<string, string | undefined>;
  // Every scenario runs in one Worker. A limit on the whole run failed on a slow runner
  // (statewalker-fsm#196): the run fails instead when no scenario ends within 5 minutes, the
  // limit the whole run had (the scale scenario, rewriting a chunk per entry on OPFS, took
  // minutes alone at a tenth of its size), and the whole stays below the job's 20 (.github/workflows/engine-browser.yml).
  beforeAll(async () => {
    results = await inWorker("scenarios on OPFS", "scenarios", { progressMs: 300_000 });
  }, 15 * 60_000);
  for (const scenario of scenarios) {
    it(scenario.name, () => {
      expect(results.has(scenario.name), "the Worker ran it").toBe(true);
      expect(results.get(scenario.name)).toBeUndefined();
    });
  }
});

describe("clock port: systemClock, the page-lifetime clock", () => {
  for (const test of clockSuite.tests) {
    it(test.name, () =>
      test.run({
        clock: systemClock(),
        advance: (ms) => new Promise((r) => setTimeout(r, ms + 5)),
      }),
    );
  }
  it("an alarm that came due while nothing ran fires as soon as it is armed", async () => {
    const clock = systemClock();
    const fired = new Promise<void>((resolve) => clock.onAlarm(resolve));
    clock.setAlarm(clock.now() - 60_000);
    await fired;
  });
});
