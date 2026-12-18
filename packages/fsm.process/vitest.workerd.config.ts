import { defineConfig, mergeConfig } from "vitest/config";
import { testBudget } from "../../vitest.test-budget.ts";
import { workspaceSources } from "../../vitest.workspace-sources.ts";

// The workerd runtime's tests (`pnpm test:workerd`): Vitest in Node starts the test worker
// (test/workerd/worker.ts, bundled with esbuild) in workerd through Miniflare, and runs the port
// suites of the durable-object entry and every engine scenario there. Tests list them from the
// conformance entry, read in Node; workspace packages come from source (workspaceSources).
export default mergeConfig(
  mergeConfig(workspaceSources, testBudget),
  defineConfig({
    resolve: {
      // workerd's Workflows engine, the reference of the step API's conformance in workerd
      // (test/workerd/workflows.workerd.test.ts), runs in Node over this stand-in.
      alias: {
        "cloudflare:workers": new URL(
          "./test/workflows/workerd/cloudflare-workers.ts",
          import.meta.url,
        ).pathname,
      },
    },
    test: {
      include: ["test/workerd/**/*.workerd.test.ts"],
      // The test worker, bundled once for the run.
      globalSetup: ["test/workerd/global-setup.ts"],
      testTimeout: 60_000,
      hookTimeout: 60_000,
    },
  }),
);
