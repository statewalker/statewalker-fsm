import { defineConfig, mergeConfig } from "vitest/config";
import { workspaceSources } from "../../vitest.workspace-sources.ts";

export default mergeConfig(
  workspaceSources,
  defineConfig({
    test: {
      environment: "happy-dom",
      include: ["test/**/*.test.ts", "test/**/*.test.tsx"],
      testTimeout: 30_000,
    },
  }),
);
