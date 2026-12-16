// The apps' e2e step timeout (STEP_MS, shared-browser.ts): Playwright polls a step's locator
// every 100 ms under it, so a step costs about what the page takes (statewalker/statewalker-fsm#329).
import { type Browser, expect as baseExpect } from "playwright/test";
import { afterAll, beforeAll, expect as check, describe, inject, it } from "vitest";
import { overBudget } from "../../../vitest.test-budget.check.ts";
import { connectBrowser, STEP_MS, stepRetry } from "./shared-browser.ts";

const expect = baseExpect.configure({ timeout: STEP_MS });

let browser: Browser;

beforeAll(async () => {
  browser = await connectBrowser(inject("browserEndpoint"));
});

afterAll(async () => {
  await browser?.close();
});

describe("a step of the apps' e2e tests", () => {
  it("sees a button shown at 300 ms before Playwright's 770 ms poll", async () => {
    const context = await browser.newContext();
    try {
      const page = await context.newPage();
      await page.setContent("<main></main>");
      /** Shows `html` in the page `ms` from now. */
      const show = (html: string, ms: number) =>
        page.evaluate(
          ([html, ms]) => {
            setTimeout(
              () => document.querySelector("main")?.insertAdjacentHTML("beforeend", html),
              ms,
            );
          },
          [html, ms] as const,
        );
      // A page's first waiting step polls otherwise: a test's steps come after one.
      await show("<h1>Runs</h1>", 50);
      await expect(page.getByRole("heading")).toHaveText("Runs");
      await show("<button>running</button>", 300);
      const started = performance.now();
      await expect(page.getByRole("button")).toContainText("running");
      // With a timeout of 2.5 s or more, the assertion's polls fall at 0, 20, 70, 170, 270 and
      // 770 ms: it would see the button at about 770 ms (measured: 960 ms), under STEP_MS at about
      // 400 ms (measured: 550 ms). The bound sits between, with room for a busy runner.
      check(performance.now() - started).toBeLessThan(750);
    } finally {
      await context.close();
    }
  });
});

describe("the retry of the apps' e2e tests (stepRetry)", () => {
  /** The error a failing `step` throws, as Vitest would see it. */
  async function errorOf(step: (page: import("playwright").Page) => Promise<unknown>) {
    const context = await browser.newContext();
    try {
      const page = await context.newPage();
      await page.setContent("<main></main>");
      await step(page);
    } catch (error) {
      return error as Error;
    } finally {
      await context.close();
    }
    throw new Error("the step did not fail");
  }
  const retried = (error: Error) => stepRetry.condition.test(error.message);

  it("retries a step that timed out once: an assertion or an action (statewalker/statewalker-fsm#373)", async () => {
    const assertion = await errorOf((page) =>
      expect(page.getByRole("button")).toBeVisible({ timeout: 50 }),
    );
    const action = await errorOf((page) => page.getByRole("button").click({ timeout: 50 }));
    // An element there in another state: Playwright aligns Expected and Received ("Timeout:  50ms").
    const aligned = await errorOf(async (page) => {
      await page.setContent('<p data-testid="status">starting</p>');
      await expect(page.getByTestId("status")).toHaveText("running", { timeout: 50 });
    });
    check(aligned.message).toMatch(/Timeout: {2}\d+ms/);
    check(retried(aligned)).toBe(true);
    check(retried(assertion)).toBe(true);
    check(retried(action)).toBe(true);
    check(stepRetry.count).toBe(1);
  });

  it("retries an attempt over the time budget, as every config does", () => {
    check(retried(overBudget(4_000) as Error)).toBe(true);
  });

  it("does not retry a failed assertion that waited for nothing", async () => {
    const wrong = await errorOf(async (page) => check(await page.title()).toBe("a title"));
    check(retried(wrong)).toBe(false);
  });
});
