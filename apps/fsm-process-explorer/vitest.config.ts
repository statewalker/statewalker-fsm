import { defineConfig, mergeConfig } from "vitest/config";
import { workspaceSources } from "../../vitest.workspace-sources.ts";

// End-to-end tests: the built app in Chromium (Playwright), its engine on each runtime
// (test/runtimes.ts). The engine's Node side is read from its sources, as every package's tests do.
export default mergeConfig(
  workspaceSources,
  defineConfig({
    test: {
      include: ["test/**/*.test.ts"],
      // The examples' end-to-end runs take 2 to 3 s each, past CI's per-test budget (about 2 s):
      // the explorer's own run start and end on OPFS take about 0.8 s each. They run only
      // explicitly, with `pnpm test:examples` (vitest.examples.config.ts).
      exclude: ["test/examples.test.ts", "**/node_modules/**"],
      testTimeout: 60_000,
      hookTimeout: 120_000,
    },
  }),
);
