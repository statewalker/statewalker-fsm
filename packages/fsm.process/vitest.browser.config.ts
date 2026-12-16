import { playwright } from "@vitest/browser-playwright";
import { defineConfig, mergeConfig } from "vitest/config";
import { testBudget } from "../../vitest.test-budget.ts";
import { workspaceSources } from "../../vitest.workspace-sources.ts";

/**
 * The modules the browser tests start Workers of (`new Worker(new URL(…))`), compiled by the dev
 * server as it starts (Vite's warm-up). The engine, about 240 modules, is compiled once per run,
 * and a file that opens a Worker waits for that in its setup: compiled on the first Worker's
 * request, the files that start first all waited for it in their `beforeAll`, over the 3 s limit
 * on loaded runners (#374, #375). Started with the server, the compile runs while Chromium starts
 * and the files load. test/browser-warmup.test.ts keeps the list whole. The engine's Worker and
 * the sweep's are not here: their scripts are bundled once for the run (test/browser/global-setup.ts)
 * and started from a Blob URL, one script instead of the engine's modules one by one (#444, #445).
 */
export const workerModules = ["./test/browser/lock-holder.ts", "./test/browser/worker-tests.ts"];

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
