import { defineConfig, mergeConfig } from "vitest/config";
import { testBudget } from "../../vitest.test-budget.ts";
import { workspaceSources } from "../../vitest.workspace-sources.ts";

// `pnpm test:e2e`: what needs a browser's layout (test/e2e), in Chromium through Playwright, on a
// Node host. CI installs the Chromium of the locked `playwright` (.github/workflows/integration.yml).
export default mergeConfig(
  mergeConfig(workspaceSources, testBudget),
  defineConfig({
    test: {
      environment: "node",
      include: ["test/e2e/**/*.e2e.ts"],
      testTimeout: 60_000,
      hookTimeout: 120_000,
    },
  }),
);
