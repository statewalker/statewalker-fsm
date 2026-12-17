// The app with its own processes, built once for the run (built-app.ts), with the seeded app of
// the CI-scale suite (explorer-scale.test.ts, scale/ci-seeds.ts), and the run's Chromium
// (shared-browser.ts).
import type { TestProject } from "vitest/node";
import { buildAppOnce } from "./built-app.ts";
import { serveBrowser } from "./shared-browser.ts";

export default async function setup(project: TestProject) {
  const removeApp = await buildAppOnce(undefined, { seeds: ["runs"] })(project);
  const closeBrowser = await serveBrowser(project);
  return async () => {
    await closeBrowser();
    await removeApp();
  };
}
