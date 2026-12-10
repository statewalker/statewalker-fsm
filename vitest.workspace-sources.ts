import type { ViteUserConfig } from "vitest/config";

// Tests read this monorepo's own packages from their sources, through the `source` condition every
// package's `exports` declares, so a fresh checkout runs `pnpm test` without building its
// workspace dependencies first, and a test never runs against a stale dist.
// The one place this decision lives: each package's Vitest config merges it with `mergeConfig`.
// The remaining entries are Vite's defaults, which `conditions` replaces rather than extends.
const clientConditions = ["source", "module", "browser", "development|production"];
const serverConditions = ["source", "module", "node", "development|production"];

export const workspaceSources: ViteUserConfig = {
  resolve: { conditions: clientConditions },
  ssr: { resolve: { conditions: serverConditions } },
};
