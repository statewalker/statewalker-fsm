import { fileURLToPath } from "node:url";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";

// The browser runtime's tests (`pnpm test:browser`): every engine scenario and the browser
// adapters in headless Chromium through Playwright. CI installs the Chromium of the locked
// `playwright` (see .github/workflows/engine-browser.yml).
const sharedViews = fileURLToPath(
  new URL("./node_modules/@statewalker/shared-views/src/index.ts", import.meta.url),
);

export default defineConfig({
  resolve: { alias: { "@statewalker/shared-views": sharedViews } },
  test: {
    include: ["test/browser/**/*.browser.test.ts", "test/checkpoint/**/*.browser.test.ts"],
    testTimeout: 60_000,
    browser: {
      enabled: true,
      headless: true,
      provider: playwright(),
      instances: [{ browser: "chromium" }],
    },
  },
});
