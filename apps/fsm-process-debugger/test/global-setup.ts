// The app with its own processes, built once for the run (built-app.ts), and the run's Chromium
// (the explorer's test/shared-browser.ts).
import { serveBrowser } from "@statewalker/fsm-process-explorer/test/shared-browser.ts";
import type { TestProject } from "vitest/node";
import { buildAppOnce } from "./built-app.ts";

export default async function setup(project: TestProject) {
  const removeApp = await buildAppOnce()(project);
  const closeBrowser = await serveBrowser(project);
  return async () => {
    await closeBrowser();
    await removeApp();
  };
}
