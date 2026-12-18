// The conformance suite in Chromium: every engine scenario, bundled by esbuild-wasm, on an
// in-memory run store, scale scenarios at the CI size (`CI_SCALE`, core/budgets.ts). New scenarios join by being exported from the conformance entry.
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import * as esbuild from "esbuild-wasm";
import wasmURL from "esbuild-wasm/esbuild.wasm?url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { webWorkerLoader } from "../../src/adapters/browser/index.ts";
import {
  clockSuite,
  runScenario,
  type ScenarioHost,
  scenarios,
} from "../../src/conformance/index.ts";
import { CI_SCALE, filesRunStore, systemClock } from "../../src/core/index.ts";
import { esbuildBundler } from "../../src/definitions/index.ts";
import { openWorker } from "./test-worker.ts";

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
  // One Worker for the file, each scenario a test of its own in it: a test times its scenario,
  // not the Worker's start (esbuild-wasm initializes on the first request, here in beforeAll).
  let worker: ReturnType<typeof openWorker>;
  beforeAll(async () => {
    worker = openWorker();
    await worker.run("scenarios on OPFS", "scenarios", { only: [] });
  });
  afterAll(() => worker.terminate());
  for (const scenario of scenarios) {
    it(scenario.name, async () => {
      const results = await worker.run("scenarios on OPFS", "scenarios", {
        only: [scenario.name],
      });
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
