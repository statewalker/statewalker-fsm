import { playwright } from "@vitest/browser-playwright";
import { defineConfig, mergeConfig } from "vitest/config";
import { testBudget } from "../../vitest.test-budget.ts";
import { workspaceSources } from "../../vitest.workspace-sources.ts";

// The browser runtime's tests (`pnpm test:browser`): every engine scenario and the browser
// adapters in headless Chromium through Playwright. CI installs the Chromium of the locked
// `playwright` (see .github/workflows/engine-browser.yml).
export default mergeConfig(
  mergeConfig(workspaceSources, testBudget),
  defineConfig({
    test: {
      include: ["test/browser/**/*.browser.test.ts"],
      testTimeout: 60_000,
      browser: {
        enabled: true,
        headless: true,
        provider: playwright(),
        instances: [{ browser: "chromium" }],
      },
    },
  }),
);
