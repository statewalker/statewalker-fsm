// Bundles the test worker once for the whole workerd run (vitest.workerd.config.ts), not once per
// test file: every file starts workerd on the same bundle (harness.ts reads it with `inject`).
import type { TestProject } from "vitest/node";
import { bundleWorker } from "./harness.ts";

declare module "vitest" {
  export interface ProvidedContext {
    /** The test worker (test/workerd/worker.ts) as one ES module. */
    workerdBundle: string;
  }
}

export default async function setup(project: TestProject) {
  project.provide("workerdBundle", await bundleWorker());
}
