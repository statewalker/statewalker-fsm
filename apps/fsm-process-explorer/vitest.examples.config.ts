import { defineConfig, mergeConfig } from "vitest/config";
import { testBudget } from "../../vitest.test-budget.ts";
import { workspaceSources } from "../../vitest.workspace-sources.ts";

// `pnpm test:examples`: fsm-process.core's example processes run end to end in the explorer
// (test/examples.test.ts), on each runtime of test/runtimes.ts; CI runs them on every runtime,
// each within the test time budget (vitest.test-budget.ts).
export default mergeConfig(
  mergeConfig(workspaceSources, testBudget),
  defineConfig({
    test: {
      include: ["test/examples.test.ts"],
      // The app, built once for the run (test/built-app.ts).
      globalSetup: ["test/global-setup-examples.ts"],
      testTimeout: 60_000,
      hookTimeout: 120_000,
    },
  }),
);
