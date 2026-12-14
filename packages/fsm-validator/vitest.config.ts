import { defineConfig, mergeConfig } from "vitest/config";
import { testBudget } from "../../vitest.test-budget.ts";

export default mergeConfig(
  testBudget,
  defineConfig({
    test: {
      exclude: ["**/tmp/*"],
    },
  }),
);
