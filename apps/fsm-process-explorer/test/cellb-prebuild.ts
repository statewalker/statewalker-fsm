// The CellB runtimes' builds, made once for the test run by its global setup (statewalker/cellb.dev#466):
// the apps' host bundled, and `cellb build` of it over the built app, in a cache folder the test
// processes read (`inject("cellbCache")`, runtimes.ts). A suite's setup then only starts its
// spare process or tab: the builds took a suite's beforeAll past the 3 s limit on a GitHub runner.
// Not in watch mode (a rerun keeps its first global setup). The scale tests' seeding host is bundled
// there too, and its project over each seeded app the setup made (ci-seeds.ts); a suite's own
// seeded app is built by the first test process that needs it.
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
import { buildTab } from "./cellb-browser/tab-build.ts";
import { bundleHost, ENGINE_HOST } from "./host-bundle.ts";
import { RUNTIMES } from "./runtime-names.ts";
import { SEED_HOST } from "./scale/seed-host-entry.ts";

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
 * runtime runs, also builds the host's project over the built app `app`, and the seeding host's
 * over each of `seededApps`, into the run's cache and provides it. Resolves the run folder's
 * removal.
 */
export async function prebuildCellb(
  project: SetupProject,
  app: string,
  { seededApps = [] }: { seededApps?: string[] } = {},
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
    // The seeding host too: the CI-scale suites start their runtime over it in their setup, and
    // bundling it there took 0.6 s of their 3 s (statewalker/statewalker-fsm#329). Its project is
    // over each suite's seeded app, so it is built there.
    await Promise.all([
      bundleHost(ENGINE_HOST, cache).then((script) =>
        cachedCellbProject(cache, entry, app, script),
      ),
      // The CI-scale suites' seeded apps (statewalker/cellb.dev#491): built in their setup, which
      // has no retry, it took 0.5 s of their 3 s.
      bundleHost(SEED_HOST, cache).then((script) =>
        Promise.all(seededApps.map((seeded) => cachedCellbProject(cache, entry, seeded, script))),
      ),
      // cellb-browser's tab files: each test process bundled its own in its first setup (0.5 s).
      RUNTIMES.includes("cellb-browser") ? buildTab(entry, cache) : undefined,
    ]);
  } catch (error) {
    await remove();
    throw error;
  }
  project.provide("cellbCache", cache);
  return remove;
}
