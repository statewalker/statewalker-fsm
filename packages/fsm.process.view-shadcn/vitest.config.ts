import { defineConfig, mergeConfig } from "vitest/config";
import { testBudget } from "../../vitest.test-budget.ts";
import { workspaceSources } from "../../vitest.workspace-sources.ts";

export default mergeConfig(
  mergeConfig(workspaceSources, testBudget),
  defineConfig({
    test: {
      environment: "happy-dom",
      include: ["test/**/*.test.ts", "test/**/*.test.tsx"],
      testTimeout: 30_000,
    },
  }),
);
