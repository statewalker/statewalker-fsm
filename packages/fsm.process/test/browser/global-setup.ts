// Builds, once for the whole browser run (vitest.browser.config.ts), what the Worker tests run, with
// the native bundler: their setup then only starts their Worker. Loading esbuild-wasm and bundling
// in their setup took it over the 3 s limit on loaded runners (#374, #444, #445); the browser
// bundler has its own tests (examples.browser.test.ts).
import { build } from "esbuild";
import type { TestProject } from "vitest/node";
import { SOURCE_CONDITION } from "../../../../vitest.workspace-sources.ts";
import { expenseLibrary } from "../../src/conformance/hitl-scenarios.ts";
import { shapeLibrary } from "../../src/conformance/index.ts";
import { BASE_SHAPE } from "../../src/core/index.ts";
import { type Bundler, buildLibrary, type ProcessBundle } from "../../src/index.ts";
import { nodeBundler } from "../../src/node/index.ts";
import { bundleKey } from "./bundle-key.ts";

declare module "vitest" {
  export interface ProvidedContext {
    /** The Expense library's bundles, for page-worker and browser-host.browser.test.ts. */
    expenseBundles: ProcessBundle[];
    /**
     * The sweep point's bundles (scale-sweep.browser.test.ts): each module the bundler made, by
     * its input (`bundleKey`).
     */
    sweepModules: Record<string, string>;
    /**
     * The Worker scripts the Worker tests start (from a Blob URL), each bundled into one module:
     * a Worker then loads one script, not the engine's 250 modules from the dev server (#444).
     */
    workerScripts: Record<WorkerScript, string>;
  }
}

/** The Worker scripts, by name: their entry modules. */
const WORKER_SCRIPTS = {
  engine: "./engine-worker.ts",
  host: "./host-worker.ts",
  sweep: "../scale/sweep/browser-worker.ts",
  tests: "./worker-tests.ts",
} as const;
export type WorkerScript = keyof typeof WORKER_SCRIPTS;

async function workerScripts(): Promise<Record<WorkerScript, string>> {
  const out = {} as Record<WorkerScript, string>;
  for (const [name, entry] of Object.entries(WORKER_SCRIPTS) as Array<[WorkerScript, string]>) {
    const built = await build({
      entryPoints: [new URL(entry, import.meta.url).pathname],
      bundle: true,
      format: "esm",
      platform: "browser",
      // The workspace's packages from their sources, as Vite serves the other tests' modules.
      conditions: [SOURCE_CONDITION],
      metafile: true,
      // Minified, its names kept (errors and stacks name their functions): a Worker parsing the
      // engine's 2.7 MB bundle took 85-160 ms to start, minified (1.2 MB) 55-110 ms (#481).
      minify: true,
      keepNames: true,
      write: false,
      logLevel: "error",
    });
    const stale = Object.keys(built.metafile.inputs).filter(
      (p) => /\/dist\//.test(p) && !p.includes("node_modules/.pnpm"),
    );
    if (stale.length)
      throw new Error(`the ${name} Worker script reads built files: ${stale.join(", ")}`);
    out[name] = built.outputFiles[0].text;
  }
  return out;
}

export default async function setup(project: TestProject) {
  project.provide("workerScripts", await workerScripts());
  const bundler = nodeBundler();
  const built = await buildLibrary(expenseLibrary(), { bundler });
  if (!built.valid) throw new Error(JSON.stringify(built.issues));
  project.provide("expenseBundles", built.bundles);
  // The sweep's Worker asks the page to bundle each process of its point: recorded here.
  const sweepModules: Record<string, string> = {};
  const recording: Bundler = async (input) =>
    (sweepModules[bundleKey(input)] = await bundler(input));
  const sweep = await buildLibrary(shapeLibrary(BASE_SHAPE.depth), { bundler: recording });
  if (!sweep.valid) throw new Error(JSON.stringify(sweep.issues));
  project.provide("sweepModules", sweepModules);
}
