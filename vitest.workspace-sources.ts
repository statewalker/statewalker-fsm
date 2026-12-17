import type { ViteUserConfig } from "vitest/config";

// Tests read this monorepo's own packages from their sources, through the `source` condition every
// package's `exports` declares, so a fresh checkout runs `pnpm test` without building its
// workspace dependencies first, and a test never runs against a stale dist.
// The one place this decision lives: each package's Vitest config merges it with `mergeConfig`.
// The remaining entries are Vite's defaults, which `conditions` replaces rather than extends.
// Bundles a test builds itself (esbuild, outside Vite) resolve with the same condition.
export const SOURCE_CONDITION = "source";
const clientConditions = [SOURCE_CONDITION, "module", "browser", "development|production"];
const serverConditions = [SOURCE_CONDITION, "module", "node", "development|production"];

export const workspaceSources: ViteUserConfig = {
  resolve: { conditions: clientConditions },
  ssr: { resolve: { conditions: serverConditions } },
  // Global setups run in Vitest's own `__vitest__` environment, which starts from Vite's default
  // conditions: there too, so that a setup can make what the tests need from the sources (the
  // apps' CI-scale seeds, statewalker/cellb.dev#491).
  environments: { __vitest__: { resolve: { conditions: serverConditions } } },
};
