import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// @statewalker/shared-views comes from source until it is published (see the catalog in
// pnpm-workspace.yaml): a git checkout has no dist, so it is read from its sources (tsconfig
// `paths` does the same for the type checker).
const sharedViews = fileURLToPath(
  new URL("./node_modules/@statewalker/shared-views/src/index.ts", import.meta.url),
);

export default defineConfig({
  resolve: { alias: { "@statewalker/shared-views": sharedViews } },
  test: {
    // test/browser runs in Chromium (vitest.browser.config.ts), test/workerd in workerd
    // (vitest.workerd.config.ts).
    exclude: ["**/tmp/*", "**/node_modules/**", "test/browser/**", "test/workerd/**"],
  },
});
