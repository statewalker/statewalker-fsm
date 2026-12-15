// One Chromium for the whole run, launched by the globalSetup (global-setup.ts), which both apps'
// CI test files connect to: launching and closing a browser in each file's beforeAll/afterAll took
// up to 3 s on a busy GitHub runner, over the budget's limit for a file's own hooks
// (statewalker/statewalker-fsm#238). Each test still opens its own browser context.
import { type Browser, chromium } from "playwright";
import type { TestProject } from "vitest/node";

declare module "vitest" {
  export interface ProvidedContext {
    /** The WebSocket endpoint of the run's Chromium. */
    browserEndpoint: string;
  }
}

/** A globalSetup step: launches the run's Chromium and provides its endpoint. */
export async function serveBrowser(project: TestProject): Promise<() => Promise<void>> {
  const server = await chromium.launchServer();
  project.provide("browserEndpoint", server.wsEndpoint());
  return () => server.close();
}

/**
 * How long a test's step (a Playwright assertion or action) may wait, in ms. Under 2.5 s,
 * Playwright polls its locator every 100 ms; from 2.5 s on, every 500 ms after its first 270 ms,
 * so a step ready at 300 ms took 770 ms, and the CellB runtimes' slower steps pushed a test over
 * the 3 s limit (statewalker/statewalker-fsm#329). A step that needs longer leaves its test over
 * that limit anyway (vitest.test-budget.ts).
 */
export const STEP_MS = 2_400;

/** Connects a test file to the run's Chromium (`inject("browserEndpoint")`). */
export function connectBrowser(endpoint: string): Promise<Browser> {
  return chromium.connect(endpoint);
}
