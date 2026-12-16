import { defineConfig, mergeConfig } from "vitest/config";
import { testBudget } from "../../vitest.test-budget.ts";
import { workspaceSources } from "../../vitest.workspace-sources.ts";

// End-to-end tests: the built app in Chromium (Playwright), its engine on each runtime
// (test/runtimes.ts). The engine's Node side is read from its sources, as every package's tests do.
export default mergeConfig(
  mergeConfig(workspaceSources, testBudget),
  defineConfig({
    test: {
      include: ["test/**/*.test.ts"],
      // The app, built once for the run (test/built-app.ts).
      globalSetup: ["test/global-setup.ts"],
      // The examples run explicitly: pnpm test:examples (vitest.examples.config.ts), and DocSite's
      // debugger flows with pnpm test:docsite (vitest.docsite.config.ts).
      exclude: ["test/examples.test.ts", "test/docsite.test.ts", "**/node_modules/**"],
      // One file at a time: each drives its own Chromium and engines, and on a 4-core runner two
      // of them at once slowed each other's tests past the budget (statewalker/statewalker-fsm#238).
      fileParallelism: false,
      testTimeout: 60_000,
      hookTimeout: 120_000,
    },
  }),
);
