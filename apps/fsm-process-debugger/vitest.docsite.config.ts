import { defineConfig, mergeConfig } from "vitest/config";
import { testBudget } from "../../vitest.test-budget.ts";
import { workspaceSources } from "../../vitest.workspace-sources.ts";

// `pnpm test:docsite`: the DocSite example's debugger flows (test/docsite.test.ts) on a Node host,
// with fsm-process.core's example processes; `pnpm test:docsite:shots` also writes the example's
// README screenshots (DOCSITE_SHOTS). Like the other explicit commands, the screenshots run (at
// twice the pixels) does not merge the CI test budget.
export default mergeConfig(
  process.env.DOCSITE_SHOTS ? workspaceSources : mergeConfig(workspaceSources, testBudget),
  defineConfig({
    test: {
      include: ["test/docsite.test.ts"],
      // The app with the example processes, built once for the run (test/built-app.ts).
      globalSetup: ["test/global-setup-examples.ts"],
      testTimeout: 60_000,
      hookTimeout: 120_000,
    },
  }),
);
