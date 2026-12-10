import { defineConfig, mergeConfig } from "vitest/config";
import { workspaceSources } from "../../vitest.workspace-sources.ts";

// The scale scenario against its budgets (`pnpm test:scale`, src/core/budgets.ts): alone, after
// the other tests, so no other test file shares the machine while it is measured.
export default mergeConfig(
  workspaceSources,
  defineConfig({
    test: {
      include: ["test/scale/**/*.scale.test.ts"],
      fileParallelism: false,
      // One process of its own.
      pool: "forks",
    },
  }),
);
