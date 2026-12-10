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
      // One process of its own, its heap capped under the memory budget: V8 grows a heap lazily up
      // to what the machine allows, so an uncapped peak measures the runner's memory, not the
      // engine's. Past the cap the process fails, as a run past the budget should.
      pool: "forks",
      execArgv: ["--max-old-space-size=384"],
    },
  }),
);
