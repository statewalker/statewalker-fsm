// The app with its own processes, built once for the run (built-app.ts), with the seeded apps of
// the CI-scale suites (debugger-scale.test.ts, the explorer's test/scale/ci-seeds.ts), and the
// run's Chromium (the explorer's test/shared-browser.ts).
import { serveBrowser } from "@statewalker/fsm-process-explorer/test/shared-browser.ts";
import type { TestProject } from "vitest/node";
import { buildAppOnce } from "./built-app.ts";

export default async function setup(project: TestProject) {
  const removeApp = await buildAppOnce(undefined, { seeds: ["tree", "history"] })(project);
  const closeBrowser = await serveBrowser(project);
  return async () => {
    await closeBrowser();
    await removeApp();
  };
}
