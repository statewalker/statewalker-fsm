import { defineConfig, mergeConfig } from "vitest/config";
import { workspaceSources } from "../../vitest.workspace-sources.ts";

// The apps at full scale (statewalker-root#774): only explicitly, `pnpm test:scale`, never in a
// pull request's CI. One test at a time; a size may take many minutes to seed (cached after).
export default mergeConfig(
  workspaceSources,
  defineConfig({
    test: {
      include: ["test/scale/**/*.scale.ts"],
      // The run's folder for the CellB runtimes' folders, removed with the run.
      globalSetup: ["../fsm-process-explorer/test/global-setup-scale.ts"],
      testTimeout: 4 * 60 * 60_000,
      hookTimeout: 10 * 60_000,
      fileParallelism: false,
    },
  }),
);
