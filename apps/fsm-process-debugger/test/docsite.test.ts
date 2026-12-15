// The DocSite example (statewalker/statewalker-fsm#356) in the debugger, its engine on a Node host
// seeded with DocSite's registered run: one real run kept in git (webrun-vcs, written by claude),
// and its scenarios, alternatives of it on branches of its repository whose agent states replay
// the run's recorded calls. No agent is called: each test opens a scenario and drives one flow.
// With DOCSITE_SHOTS=<folder> each flow also writes its screenshot there (deviceScaleFactor 2):
// `pnpm test:docsite:shots` writes the example README's screenshots.
import type { ProcessBundle } from "@statewalker/fsm-process.core";
import {
  exampleBundles,
  fillRequest,
  labelsOf,
} from "@statewalker/fsm-process-explorer/test/example-forms.ts";
import { type Runtime, startRuntime } from "@statewalker/fsm-process-explorer/test/runtimes.ts";
import {
  type Browser,
  expect as baseExpect,
  chromium,
  type Locator,
  type Page,
} from "playwright/test";
import { afterAll, afterEach, beforeAll, beforeEach, describe, inject, it } from "vitest";
import { seedDocSiteRun } from "../../../packages/fsm-process.core/examples/docsite-run.ts";

const expect = baseExpect.configure({ timeout: 20_000 });
const SHOTS = process.env.DOCSITE_SHOTS;
const WIDTH = 1600;

let browser: Browser;
let bundles: ProcessBundle[];
let runtime: Runtime;
let page: Page;
let errors: string[] = [];

// One host for the file, seeded once: each test opens a scenario of its own.
beforeAll(async () => {
  bundles = await exampleBundles();
  browser = await chromium.launch();
  runtime = await startRuntime("node", inject("builtApp"), {
    home: async (home) => {
      await seedDocSiteRun(home);
    },
  });
  // Restarted, the host resumes the runs it finds running: the seeded scenarios.
  await runtime.restart();
});
afterAll(async () => {
  await runtime?.close();
  await browser?.close();
});

beforeEach(async () => {
  const context = await browser.newContext({
    viewport: { width: WIDTH, height: 1000 },
    deviceScaleFactor: SHOTS ? 2 : 1,
  });
  page = await context.newPage();
  errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
});
afterEach(async () => {
  await page.context().close();
  baseExpect(errors, "page errors").toEqual([]);
});

const region = (name: string) => page.getByRole("region", { name, exact: true });
const toolbar = () => region("Run control");
const button = (name: string) => toolbar().getByRole("button", { name, exact: true });
const targetSelect = () => page.getByRole("combobox", { name: "Target", exact: true });
const tree = () => region("Run tree");
const cards = (text: RegExp) =>
  region("Requests").locator("section[data-surface]").filter({ hasText: text });

/** Opens a run of the seeded home in the debugger. */
async function open(run: string) {
  await page.goto(`${runtime.url}#run=${run}`);
  await expect(toolbar()).toContainText(/live|finished/);
}

/** Writes the flow's screenshot when asked to (DOCSITE_SHOTS). */
async function shot(name: string, clip?: { x: number; y: number; width: number; height: number }) {
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}.png`, ...(clip ? { clip } : {}) });
}

/** The width of a region, as a share of the page's. */
async function widthShare(locator: Locator) {
  return ((await locator.boundingBox())?.width ?? 0) / WIDTH;
}

describe("DocSite's registered run in the debugger", () => {
  it("stops at a breakpoint on a section's Draft while three sections run, and steps", async () => {
    await open("scenario-sections");
    await expect(toolbar()).toContainText("live, paused");
    // DocSite's chart is wide: it scrolls in its column, and the run tree and the right column
    // (requests, data) keep their share of the page.
    await expect(region("State chart").locator("[data-process='DocSite']")).toBeVisible();
    baseExpect(await widthShare(region("Data"))).toBeGreaterThan(0.25);
    baseExpect(await widthShare(tree())).toBeGreaterThan(0.2);
    const bps = region("Breakpoints");
    await bps.getByLabel("Kind").selectOption("state");
    await bps.getByLabel("Target").fill("Draft");
    await bps.getByRole("button", { name: "Add" }).click();
    await expect(bps).toContainText("state Draft");
    await button("Continue").click();
    await expect(toolbar()).toContainText("stopped: breakpoint");
    await expect(tree()).toContainText(/DocSection ×10: .*3 running/);
    await tree().getByRole("button", { name: "Expand" }).click();
    await expect(tree().locator("[data-group] [data-instance]")).toHaveCount(10);
    // the timeline and the run tree: three sections at work, the others waiting their turn
    await shot("01-run-tree", { x: 0, y: 0, width: WIDTH, height: 820 });
    await shot("02-breakpoint");
    await button("Step into").click();
    await expect(toolbar()).toContainText(/paused|stopped/);
    await shot("03-step");
    // the data of a section at its Draft: its section, and the notes and sources it gathered
    await tree()
      .getByRole("button", { name: /^root\.1 / })
      .click();
    await expect(region("Data")).toContainText("root.1 (DocSection)");
    await expect(region("Data")).toContainText("notes");
    await region("Data").getByText("notes", { exact: true }).scrollIntoViewIfNeeded();
    await shot("04-section-data");
  });

  it("parks failed sections on a person, and retries them from the UI", async () => {
    await open("scenario-recovery");
    const failed = cards(/the agent failed/);
    await expect(failed.first()).toBeVisible();
    await tree().getByRole("button", { name: "Expand" }).click();
    await tree()
      .getByRole("button", { name: /^root\.7 / })
      .click();
    await expect(region("State chart").locator("[data-process='DocSection']")).toBeVisible();
    await shot("07-failed-sections");
    const label = labelsOf(bundles);
    // Each failed section is retried; its recorded calls replay until the site asks to publish.
    const publish = cards(/Publish the webrun-vcs documentation site/);
    while ((await publish.count()) === 0) {
      // One card at a time, by its surface: a card being answered disappears.
      const id = await failed
        .first()
        .getAttribute("data-surface", { timeout: 200 })
        .catch(() => null);
      if (!id) {
        await page.waitForTimeout(50);
        continue;
      }
      const card = region("Requests").locator(`section[data-surface="${id}"]`);
      await fillRequest(card, { action: "accept", value: { choice: "retry" } }, label);
      await expect(card).toHaveCount(0);
    }
    await expect(tree()).toContainText(/DocSection ×10: 10 done/);
    await shot("08-recovered");
  });

  it("takes the publish approval in the UI, and the run ends", async () => {
    await open("scenario-approval");
    const approval = cards(/Publish the webrun-vcs documentation site/);
    await expect(approval).toHaveCount(1);
    await approval.getByLabel(/^Comment/).fill("Reviewed: 11 pages, links checked.");
    await approval.getByRole("radio").and(approval.locator('[value="approve"]')).check();
    await tree().getByRole("button", { name: "Expand" }).first().click();
    await shot("06-hitl-approval");
    await approval.getByRole("button", { name: "Submit" }).click();
    await expect(toolbar()).toContainText("finished: read-only");
    await expect(targetSelect().locator("option:checked")).toContainText("completed");
  });

  it("travels back on the registered run's timeline, and restarts from there", async () => {
    await open("real");
    await expect(toolbar()).toContainText("finished: read-only");
    const original = page.url();
    await page.getByRole("tab", { name: "Event log" }).click();
    await region("History")
      .getByRole("button", { name: /^Go to step/ })
      .nth(1)
      .click();
    await expect(toolbar()).toContainText("finished: read-only, at");
    await expect(region("Data")).toContainText(/Active path\s*DocSite \//);
    await shot("05-timeline-travel-back");
    // A new alternative: one more branch of the run's repository, its agents replaying.
    await button("Restart from here").click();
    await expect(page).not.toHaveURL(original);
    await expect(page).toHaveURL(/#run=/);
    await expect(targetSelect().locator("option:checked")).toHaveText(/DocSite .+\(/);
    await expect(toolbar()).toContainText(/live/);
    await shot("09-restart-from-here");
  });
});
