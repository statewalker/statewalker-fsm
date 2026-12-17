// The app, built once per test run by the Vitest config's globalSetup (global-setup.ts, or
// global-setup-examples.ts with fsm.process's example processes), not once per test file: the
// files read its folder with `inject("builtApp")`. The build runs in a Node process of its own:
// build.mjs needs plain Node (Vitest's module runner has no import.meta.resolve).
import { execFile } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { prebuildCellb } from "@statewalker/fsm-process-explorer/test/cellb-prebuild.ts";
import type { CiShape, SeededApp } from "@statewalker/fsm-process-explorer/test/scale/ci-seeds.ts";
import type { TestProject } from "vitest/node";

declare module "vitest" {
  export interface ProvidedContext {
    /** The folder of the built app. */
    builtApp: string;
  }
}

const buildModule = new URL("../build.mjs", import.meta.url).href;
/** The CI seeds' module (scale/ci-seeds.ts), loaded through the test project's Vite server. */
const CI_SEEDS = fileURLToPath(
  new URL("../../fsm-process-explorer/test/scale/ci-seeds.ts", import.meta.url),
);

/**
 * A globalSetup building the app with `library` (its own processes when absent), and the seeded
 * apps of the CI-scale suites' `seeds` over it (scale/ci-seeds.ts, provided as `ciSeeds`).
 */
export function buildAppOnce(library?: string, { seeds }: { seeds?: CiShape[] } = {}) {
  return async (project: TestProject) => {
    const outdir = await mkdtemp(join(tmpdir(), "fsm-process-debugger-"));
    // React's production build, unminified: the tests time the app, not React's development checks.
    const options = JSON.stringify({ outdir, production: true, ...(library ? { library } : {}) });
    const script = `const { build } = await import(${JSON.stringify(buildModule)}); await build(${options});`;
    await promisify(execFile)(process.execPath, ["--input-type=module", "-e", script]).catch(
      async (error) => {
        await rm(outdir, { recursive: true, force: true });
        throw error;
      },
    );
    project.provide("builtApp", outdir);
    let seeded: Partial<Record<CiShape, SeededApp>> = {};
    // Through the test project's module runner: the seeds read the engine from its sources.
    const ciSeeds = async () =>
      (await project.import(
        CI_SEEDS,
      )) as typeof import("@statewalker/fsm-process-explorer/test/scale/ci-seeds.ts");
    // The seeded apps, then the CellB runtimes' builds over the app and over them, once for the
    // run (cellb-prebuild.ts).
    const removeCellb = await (async () => {
      if (seeds?.length && !project.config.watch) {
        seeded = await (await ciSeeds()).makeCiSeeds(outdir, seeds);
        project.provide("ciSeeds", seeded);
      }
      return prebuildCellb(project, outdir, {
        seededApps: Object.values(seeded).map((s) => s.app),
      });
    })().catch(async (error) => {
      if (Object.keys(seeded).length) await (await ciSeeds()).removeCiSeeds(seeded);
      await rm(outdir, { recursive: true, force: true });
      throw error;
    });
    return async () => {
      await removeCellb();
      if (Object.keys(seeded).length) await (await ciSeeds()).removeCiSeeds(seeded);
      await rm(outdir, { recursive: true, force: true });
    };
  };
}
