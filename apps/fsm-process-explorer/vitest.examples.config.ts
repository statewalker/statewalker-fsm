import { defineConfig, mergeConfig } from "vitest/config";
import { workspaceSources } from "../../vitest.workspace-sources.ts";

// `pnpm test:examples`: fsm-process.core's example processes run end to end in the explorer
// (test/examples.test.ts). Run explicitly, not in CI: each takes 2 to 3 s, past CI's per-test
// budget (about 2 s), mostly the explorer's own run start and end on OPFS (about 0.8 s each).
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
