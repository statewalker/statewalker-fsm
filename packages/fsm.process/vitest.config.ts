import { defineConfig, mergeConfig } from "vitest/config";
import { testBudget } from "../../vitest.test-budget.ts";
import { workspaceSources } from "../../vitest.workspace-sources.ts";

export default mergeConfig(
  mergeConfig(workspaceSources, testBudget),
  defineConfig({
    resolve: {
      // workerd's Workflows engine, the conformance tests' reference, runs in-process over this
      // stand-in (test/workflows/workerd/README.md).
      alias: {
        "cloudflare:workers": new URL(
          "./test/workflows/workerd/cloudflare-workers.ts",
          import.meta.url,
        ).pathname,
      },
    },
    test: {
      // CellB, the conformance tests' Workflows host (test/workflows/cellb/), is run through
      // Vite: its dependencies resolve to their TypeScript sources under the `source` condition.
      server: { deps: { inline: [/@statewalker[+/]cellb/] } },
      // test/browser runs in Chromium (vitest.browser.config.ts), test/workerd in workerd
      // (vitest.workerd.config.ts), test/scale alone (vitest.scale.config.ts).
      exclude: [
        "**/tmp/*",
        "**/node_modules/**",
        "test/browser/**",
        "test/workerd/**",
        "test/scale/**",
        // The skill evaluations' recorded runs hold the fake repositories' own tests.
        "docs/from-description-to-run/evals/runs/**",
      ],
    },
  }),
);
