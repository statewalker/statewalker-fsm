import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// The workerd runtime's tests (`pnpm test:workerd`): Vitest in Node starts the test worker
// (test/workerd/worker.ts, bundled with esbuild) in workerd through Miniflare, and runs the port
// suites of the durable-object entry and every engine scenario there. Tests list them from the
// conformance entry, read in Node: @statewalker/shared-views from source (vitest.config.ts).
const sharedViews = fileURLToPath(
  new URL("./node_modules/@statewalker/shared-views/src/index.ts", import.meta.url),
);

export default defineConfig({
  resolve: { alias: { "@statewalker/shared-views": sharedViews } },
  test: {
    include: ["test/workerd/**/*.workerd.test.ts", "test/checkpoint/**/*.workerd.test.ts"],
    testTimeout: 60_000,
    hookTimeout: 60_000,
  },
});
