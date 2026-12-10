// The worker-thread loader (statewalker-fsm#115) as a host's process loader: every engine
// scenario runs with its code in worker threads, under the default step budget, as workerd runs
// them through its Worker Loader.
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, it } from "vitest";
import { scenarios } from "../../src/conformance/index.ts";
import { filesRunStore } from "../../src/core/index.ts";
import { nodeBundler, workerThreadLoader } from "../../src/node/index.ts";

describe("engine scenarios with the worker-thread loader", () => {
  for (const scenario of scenarios) {
    it(
      scenario.name,
      () =>
        scenario.run({
          bundler: nodeBundler(),
          runStore: () => filesRunStore(new MemFilesApi()),
          loader: (bundles) =>
            workerThreadLoader({ source: async (hash) => bundles.get(hash), idleMs: 500 }),
          budgetLoader: (bundles, budget) =>
            workerThreadLoader({ source: async (hash) => bundles.get(hash), budget, idleMs: 500 }),
          scale: 0.1,
        }),
      scenario.name.startsWith("scale:") ? 60_000 : 30_000,
    );
  }
});
