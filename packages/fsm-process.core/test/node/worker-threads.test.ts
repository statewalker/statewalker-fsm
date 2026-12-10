// The worker-thread loader (statewalker-fsm#115) as a host's process loader: every engine
// scenario runs with its code in worker threads, under the default step budget, as workerd runs
// them through its Worker Loader.
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, it } from "vitest";
import { scenarios } from "../../src/conformance/index.ts";
import { filesRunStore } from "../../src/core/index.ts";
import { nodeBundler, workerThreadLoader } from "../../src/node/index.ts";

// The scale scenarios measure the engine with its code in-isolate; with the code in workers, the
// hot-set check races the last child's eviction (statewalker/statewalker-fsm#174).
const inWorkers = scenarios.filter((s) => !s.name.startsWith("scale:"));

describe("engine scenarios with the worker-thread loader", () => {
  for (const scenario of inWorkers) {
    it(
      scenario.name,
      () =>
        scenario.run({
          bundler: nodeBundler(),
          runStore: () => filesRunStore(new MemFilesApi()),
          loader: (bundles) => workerThreadLoader({ source: async (hash) => bundles.get(hash) }),
          budgetLoader: (bundles, budget) =>
            workerThreadLoader({ source: async (hash) => bundles.get(hash), budget }),
          scale: 0.1,
        }),
      30_000,
    );
  }
});
