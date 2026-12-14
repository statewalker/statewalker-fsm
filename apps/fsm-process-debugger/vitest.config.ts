import { defineConfig, mergeConfig } from "vitest/config";
import { workspaceSources } from "../../vitest.workspace-sources.ts";

// End-to-end tests: the built app in Chromium (Playwright), its engine on each runtime
// (test/runtimes.ts). The engine's Node side is read from its sources, as every package's tests do.
export default mergeConfig(
  workspaceSources,
  defineConfig({
    test: {
      include: ["test/**/*.test.ts"],
      // The examples run explicitly: pnpm test:examples (vitest.examples.config.ts).
      exclude: ["test/examples.test.ts", "**/node_modules/**"],
      testTimeout: 60_000,
      hookTimeout: 120_000,
    },
  }),
);
