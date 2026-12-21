import { defineConfig, mergeConfig } from "vitest/config";
import { workspaceSources } from "../../vitest.workspace-sources.ts";

// statewalker-fsm#415 prototype "shallow" (throwaway): the restart-across measurements.
export default mergeConfig(
  workspaceSources,
  defineConfig({
    test: {
      include: ["test/proto415/**/*.proto.ts"],
      testTimeout: 60 * 60_000,
      hookTimeout: 20 * 60_000,
      fileParallelism: false,
    },
  }),
);
