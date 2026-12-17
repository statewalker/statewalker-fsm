// The app, built once per test run by the Vitest config's globalSetup (global-setup.ts, or
// global-setup-examples.ts with fsm.process's example processes), not once per test file: the
// files read its folder with `inject("builtApp")`. The build runs in a Node process of its own:
// build.mjs needs plain Node (Vitest's module runner has no import.meta.resolve).
import { execFile } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { prebuildCellb } from "@statewalker/fsm-process-explorer/test/cellb-prebuild.ts";
import type { TestProject } from "vitest/node";

declare module "vitest" {
  export interface ProvidedContext {
    /** The folder of the built app. */
    builtApp: string;
  }
}

const buildModule = new URL("../build.mjs", import.meta.url).href;

/** A globalSetup building the app with `library` (its own processes when absent). */
export function buildAppOnce(library?: string) {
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
    // The CellB runtimes' builds over it, once for the run (cellb-prebuild.ts).
    const removeCellb = await prebuildCellb(project, outdir).catch(async (error) => {
      await rm(outdir, { recursive: true, force: true });
      throw error;
    });
    return async () => {
      await removeCellb();
      await rm(outdir, { recursive: true, force: true });
    };
  };
}
