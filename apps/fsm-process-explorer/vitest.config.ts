import { defineConfig } from "vitest/config";

// End-to-end tests: the built app in Chromium (Playwright), the engine in its Worker on OPFS.
export default defineConfig({
  test: {
    include: ["test/**/*.test.ts"],
    testTimeout: 60_000,
    hookTimeout: 120_000,
  },
});
