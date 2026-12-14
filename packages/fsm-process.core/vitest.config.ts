import { defineConfig, mergeConfig } from "vitest/config";
import { testBudget } from "../../vitest.test-budget.ts";
import { workspaceSources } from "../../vitest.workspace-sources.ts";

export default mergeConfig(
  mergeConfig(workspaceSources, testBudget),
  defineConfig({
    test: {
      // test/browser runs in Chromium (vitest.browser.config.ts), test/workerd in workerd
      // (vitest.workerd.config.ts), test/scale alone (vitest.scale.config.ts).
      exclude: [
        "**/tmp/*",
        "**/node_modules/**",
        "test/browser/**",
        "test/workerd/**",
        "test/scale/**",
      ],
    },
  }),
);
