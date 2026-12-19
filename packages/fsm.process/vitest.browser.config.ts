import { playwright } from "@vitest/browser-playwright";
import { defineConfig, mergeConfig } from "vitest/config";
import { testBudget } from "../../vitest.test-budget.ts";
import { workspaceSources } from "../../vitest.workspace-sources.ts";

/**
 * The modules the browser tests start Workers of (`new Worker(new URL(…))`), compiled by the dev
 * server as it starts (Vite's warm-up): compiled on the first Worker's request, the files that
 * start first all waited for it in their `beforeAll`, over the 3 s limit on loaded runners (#374,
 * #375). test/browser-warmup.test.ts keeps the list whole. A Worker that runs the engine is not
 * here: its script is bundled once for the run (test/browser/global-setup.ts) and started from a
 * Blob URL. Even compiled, the engine's ~250 modules loaded one request at a time took a fresh
 * Worker 1.5 to 2.7 s on a loaded machine, in the setup of each file that opened it (#444, #445,
 * #468).
 */
export const workerModules = ["./test/browser/lock-holder.ts"];

// The browser runtime's tests (`pnpm test:browser`): every engine scenario and the browser
// adapters in headless Chromium through Playwright. CI installs the Chromium of the locked
// `playwright` (see .github/workflows/engine-browser.yml).
export default mergeConfig(
  mergeConfig(workspaceSources, testBudget),
  defineConfig({
    server: { warmup: { clientFiles: workerModules } },
    test: {
      include: ["test/browser/**/*.browser.test.ts"],
      globalSetup: ["test/browser/global-setup.ts"],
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
