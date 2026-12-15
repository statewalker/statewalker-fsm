// The CellB runtimes' builds, made once for the test run by its global setup (statewalker/cellb.dev#466):
// the apps' host bundled, and `cellb build` of it over the built app, in a cache folder the test
// processes read (`inject("cellbCache")`, runtimes.ts). A suite's setup then only starts its
// spare process or tab: the builds took a suite's beforeAll past the 3 s limit on a GitHub runner.
// Not in watch mode (a rerun keeps its first global setup). Builds the cache does not hold (a
// scale test's seeding host, over its seeded app) are made there by the first test process that
// needs them.
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { TestProject } from "vitest/node";
import { cachedCellbProject, cellbEntry } from "./cellb.ts";
import { bundleHost } from "./host-bundle.ts";
import { RUNTIMES } from "./runtime-names.ts";

declare module "vitest" {
  export interface ProvidedContext {
    /** The run's cache of CellB builds, where a CellB runtime runs. */
    cellbCache?: string;
  }
}

/**
 * A global setup's step: where a CellB runtime runs, builds the host's project over the built app
 * `app` into a new cache folder and provides it. Resolves its removal.
 */
export async function prebuildCellb(
  project: TestProject,
  app: string,
): Promise<() => Promise<void>> {
  const entry = cellbEntry();
  if (!entry || !RUNTIMES.some((r) => r === "cellb" || r === "cellb-browser"))
    return async () => {};
  // Watch mode reruns without its global setup: a cache would keep the host bundled at the
  // start after its sources changed. There each test process bundles and builds its own.
  if (project.config.watch) return async () => {};
  const cache = await mkdtemp(join(tmpdir(), "fsm-app-cellb-cache-"));
  try {
    await cachedCellbProject(cache, entry, app, await bundleHost(undefined, cache));
  } catch (error) {
    await rm(cache, { recursive: true, force: true });
    throw error;
  }
  project.provide("cellbCache", cache);
  return () => rm(cache, { recursive: true, force: true, maxRetries: 5 });
}
