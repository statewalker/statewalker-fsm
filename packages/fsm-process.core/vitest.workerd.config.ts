import { defineConfig, mergeConfig } from "vitest/config";
import { workspaceSources } from "../../vitest.workspace-sources.ts";

// The workerd runtime's tests (`pnpm test:workerd`): Vitest in Node starts the test worker
// (test/workerd/worker.ts, bundled with esbuild) in workerd through Miniflare, and runs the port
// suites of the durable-object entry and every engine scenario there. Tests list them from the
// conformance entry, read in Node; workspace packages come from source (workspaceSources).
export default mergeConfig(
  workspaceSources,
  defineConfig({
    test: {
      include: ["test/workerd/**/*.workerd.test.ts"],
      testTimeout: 60_000,
      hookTimeout: 60_000,
    },
  }),
);
