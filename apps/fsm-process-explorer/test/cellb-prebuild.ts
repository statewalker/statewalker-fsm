// The CellB runtimes' builds, made once for the test run by its global setup (statewalker/cellb.dev#466):
// the apps' host bundled, and `cellb build` of it over the built app, in a cache folder the test
// processes read (`inject("cellbCache")`, runtimes.ts). A suite's setup then only starts its
// spare process or tab: the builds took a suite's beforeAll past the 3 s limit on a GitHub runner.
// Not in watch mode (a rerun keeps its first global setup). Builds the cache does not hold (a
// scale test's seeding host, over its seeded app) are made there by the first test process that
// needs them.
//
// The setup also makes the run's folder (`inject("cellbRun")`), where the test processes make their
// CellB folders (the built projects and tab files of `cellb.ts` and `cellb-browser.ts`) and which
// its teardown removes, in Vitest's main process: a test process's exit hook never runs, since
// Vitest ends its workers by a signal (statewalker/statewalker-fsm#322). The cache is in it.
import { mkdir, mkdtemp, rm } from "node:fs/promises";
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
    /** The run's folder for the CellB folders of its test processes, where CellB is. */
    cellbRun?: string;
  }
}

type SetupProject = Pick<TestProject, "provide"> & { config: { watch: boolean } };

/** Makes the run's folder and provides it (`cellbRun`); resolves it and its removal. */
async function makeCellbRun(project: SetupProject) {
  const run = await mkdtemp(join(tmpdir(), "fsm-app-cellb-run-"));
  project.provide("cellbRun", run);
  return { run, remove: () => rm(run, { recursive: true, force: true, maxRetries: 5 }) };
}

/**
 * A global setup's step for a run that builds nothing ahead (the scale runs): where CellB is,
 * makes the run's folder and provides it. Resolves its removal.
 */
export async function cellbRunFolder(project: SetupProject): Promise<() => Promise<void>> {
  if (!cellbEntry()) return async () => {};
  return (await makeCellbRun(project)).remove;
}

/**
 * A global setup's step: where CellB is, makes the run's folder and provides it; where a CellB
 * runtime runs, also builds the host's project over the built app `app` into the run's cache and
 * provides it. Resolves the run folder's removal.
 */
export async function prebuildCellb(
  project: SetupProject,
  app: string,
): Promise<() => Promise<void>> {
  const entry = cellbEntry();
  if (!entry) return async () => {};
  const { run, remove } = await makeCellbRun(project);
  // Watch mode reruns without its global setup: a cache would keep the host bundled at the
  // start after its sources changed. There each test process bundles and builds its own.
  if (project.config.watch || !RUNTIMES.some((r) => r === "cellb" || r === "cellb-browser"))
    return remove;
  const cache = join(run, "cache");
  try {
    await mkdir(cache);
    await cachedCellbProject(cache, entry, app, await bundleHost(undefined, cache));
  } catch (error) {
    await remove();
    throw error;
  }
  project.provide("cellbCache", cache);
  return remove;
}
