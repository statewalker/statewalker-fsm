import { defineConfig, mergeConfig } from "vitest/config";
import { workspaceSources } from "../../vitest.workspace-sources.ts";

// `pnpm test:examples`: fsm-process.core's example processes run end to end in the explorer
// (test/examples.test.ts), on each runtime of test/runtimes.ts. CI runs them on the Node and workerd
// engines (FSM_RUNTIMES=node,workerd, each within its per-test budget); in the browser each
// takes 2 to 3 s (the run's start and end on OPFS), so there they run only explicitly.
export default mergeConfig(
  workspaceSources,
  defineConfig({
    test: {
      include: ["test/examples.test.ts"],
      testTimeout: 60_000,
      hookTimeout: 120_000,
    },
  }),
);
