import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// shared-views and shared-views-react come from source until they are published (see the catalog
// in pnpm-workspace.yaml), and fsm-process.core is read from its sources too: none has a dist
// here. tsconfig `paths` does the same for the type checker.
const src = (path: string) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  resolve: {
    alias: [
      {
        find: /^@statewalker\/shared-views-react$/,
        replacement: src("./node_modules/@statewalker/shared-views-react/src/index.ts"),
      },
      {
        find: /^@statewalker\/shared-views$/,
        replacement: src("./node_modules/@statewalker/shared-views/src/index.ts"),
      },
      {
        find: /^@statewalker\/fsm-process\.core$/,
        replacement: src("../fsm-process.core/src/index.ts"),
      },
      // the core's other entries (its node entry: the tests' bundler)
      {
        find: /^@statewalker\/fsm-process\.core\/(.+)$/,
        replacement: src("../fsm-process.core/src/$1/index.ts"),
      },
    ],
  },
  test: {
    environment: "happy-dom",
    include: ["test/**/*.test.ts", "test/**/*.test.tsx"],
    testTimeout: 30_000,
  },
});
