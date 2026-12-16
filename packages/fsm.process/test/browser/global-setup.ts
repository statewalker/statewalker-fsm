// Builds, once for the whole browser run (vitest.browser.config.ts), the library the page-Worker
// test runs, with the native bundler: the test's setup then only starts the Worker. Building it in
// the Worker made the setup load esbuild-wasm and bundle, over the 3 s limit on loaded runners
// (#374, #445); the browser bundler has its own tests (examples.browser.test.ts).
import type { TestProject } from "vitest/node";
import { expenseLibrary } from "../../src/conformance/hitl-scenarios.ts";
import { buildLibrary, type ProcessBundle } from "../../src/index.ts";
import { nodeBundler } from "../../src/node/index.ts";

declare module "vitest" {
  export interface ProvidedContext {
    /** The Expense library's bundles, for page-worker.browser.test.ts. */
    expenseBundles: ProcessBundle[];
  }
}

export default async function setup(project: TestProject) {
  const built = await buildLibrary(expenseLibrary(), { bundler: nodeBundler() });
  if (!built.valid) throw new Error(JSON.stringify(built.issues));
  project.provide("expenseBundles", built.bundles);
}
