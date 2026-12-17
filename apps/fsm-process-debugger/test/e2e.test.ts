// End-to-end: the built debugger in Chromium, its engine on each runtime (the explorer's
// test/runtimes.ts): the page's Worker on OPFS, or a Node host over a WebSocket. Each test has its
// own browser context (its own OPFS) and its own engine.
import { archiveFiles, downloadedBytes } from "@statewalker/fsm-process-explorer/test/archives.ts";
import {
  prepareRuntime,
  RUNTIMES,
  type Runtime,
  startRuntime,
} from "@statewalker/fsm-process-explorer/test/runtimes.ts";
import {
  connectBrowser,
  STEP_MS,
  stepRetry,
} from "@statewalker/fsm-process-explorer/test/shared-browser.ts";
import {
  expectDarkTheme,
  expectLightTheme,
} from "@statewalker/fsm-process-explorer/test/themes.ts";
import { type Browser, expect as baseExpect, type Locator, type Page } from "playwright/test";
import { afterAll, afterEach, beforeAll, beforeEach, describe, inject, it } from "vitest";

// Polled every 100 ms (STEP_MS); the first run of a context starts the engine cold, within it.
const expect = baseExpect.configure({ timeout: STEP_MS });

let browser: Browser;
let outdir: string;
let page: Page;
let runtime: Runtime;

beforeAll(async () => {
  outdir = inject("builtApp");
  browser = await connectBrowser(inject("browserEndpoint"));
});

afterAll(async () => {
  await browser?.close();
});

let errors: string[] = [];
afterEach(async (ctx) => {
  if (ctx.task.result?.state === "fail" && process.env.E2E_SHOTS) {
    await page.screenshot({ path: `${process.env.E2E_SHOTS}/${ctx.task.name.slice(0, 40)}.png` });
  }
  await page.context().close();
  await runtime.close();
  if (errors.length) throw new Error(`page errors: ${errors.join("\n")}`);
});

const region = (name: string) => page.getByRole("region", { name, exact: true });
const toolbar = () => region("Run control");
const button = (name: string) => toolbar().getByRole("button", { name, exact: true });
/** The header's pick of a run or a process (the breakpoints panel has a "Target" field too). */
const targetSelect = () => page.getByRole("combobox", { name: "Target", exact: true });

/**
 * Waits until `locator`'s text matches, or it counts `count` elements, looking every 50 ms: an
 * assertion's own polling backs off to a second, which a test of a run's progress paid in full
 * (statewalker-fsm#250).
 */
const soon = {
  text: (locator: Locator, text: RegExp) =>
    expect.poll(async () => (await locator.textContent()) ?? "", { intervals: [50] }).toMatch(text),
  count: (locator: Locator, count: number) =>
    expect.poll(() => locator.count(), { intervals: [50] }).toBe(count),
};

/** The shared components' slots a control may carry: the catalog's (Button, TextField, the
 * ChoicePicker's radios and checkboxes, CheckBox) and the components added beside them (#363). */
const SHARED_SLOTS = [
  "button",
  "input",
  "textarea",
  "native-select",
  "checkbox",
  "radio-group-item",
  "tabs-trigger",
  "toggle-group-item",
  "resizable-handle",
];

/**
 * The page's controls that do not come from a shared component: every element a person can act
 * on (by tag or role), outside the charts (which keep their own SVG) and the hidden ones, whose
 * `data-slot` is not a shared component's. Described by tag, role, slot and accessible text.
 */
function foreignControls(page: Page): Promise<string[]> {
  return page.evaluate((slots) => {
    const controls = document.querySelectorAll(
      'button, input, select, textarea, a[href], [role="button"], [role="checkbox"], [role="radio"], [role="tab"], [role="combobox"], [role="switch"], [role="slider"], [role="menuitem"], [role="separator"][tabindex]',
    );
    return [...controls]
      .filter((el) => !el.closest('[data-slot="chart-frame"], [aria-hidden="true"]'))
      .filter((el) => !slots.includes(el.getAttribute("data-slot") ?? ""))
      .map(
        (el) =>
          `${el.tagName.toLowerCase()}[role=${el.getAttribute("role") ?? ""}][data-slot=${el.getAttribute("data-slot") ?? ""}] ${(el.textContent ?? el.getAttribute("aria-label") ?? "").trim().slice(0, 40)}`,
      );
  }, SHARED_SLOTS);
}

/** Opens a process definition and starts it, paused or not; resolves once the run is open. */
async function start(process: string, paused: boolean) {
  await soon.count(page.getByRole("option", { name: `${process} (definition)` }), 1);
  await targetSelect().selectOption({ label: `${process} (definition)` });
  await soon.text(toolbar(), /no run yet/);
  await button(paused ? "Start paused" : "Start").click();
  await expect.poll(() => page.url(), { intervals: [50] }).toMatch(/#run=/);
  await soon.text(toolbar(), /live|finished/);
}

// Each test starts clean (its own runtime and page): a step that timed out is retried once.
describe.each(RUNTIMES)("the debugger, its engine on %s", { retry: stepRetry }, (name) => {
  beforeAll(() => prepareRuntime(name, outdir, { browser }));

  beforeEach(async () => {
    // The runtime makes the test's browser context: cellb-browser runs the engine in a tab of it.
    const started = await startRuntime(name, outdir, { browser });
    runtime = started;
    page = await started.context.newPage();
    page.setDefaultTimeout(STEP_MS);
    errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    // Downloads take the Blob path: headless Chromium has showSaveFilePicker, but its picker
    // cancels at once, without a person to choose a file (statewalker/statewalker-fsm#359).
    await page.addInitScript(() => {
      delete (window as { showSaveFilePicker?: unknown }).showSaveFilePicker;
    });
    await page.goto(runtime.url);
  });

  it("opens a definition without a run, its chart and no history; Start paused opens the run paused", async () => {
    await start("Steps", true);
    await expect(toolbar()).toContainText("live, paused");
    await expect(region("Held events")).toContainText("go");
    await expect(region("Data")).toContainText("Steps / Main / Prep");
    await expect(region("State chart").locator("[data-process='Steps']")).toBeVisible();
    await expect(region("Timeline").locator("[data-visit][data-state='Prep']")).toBeAttached();
  });

  /** Starts Steps paused, steps once at the live edge, and moves the cursor back to the first step. */
  async function behindTheEdge() {
    await start("Steps", true);
    await button("Step into").click();
    await expect(region("Data")).toContainText("Steps / Main / Inner / A");
    // the event log: back to the first step
    await page.getByRole("tab", { name: "Event log" }).click();
    await region("History")
      .getByRole("button", { name: /^Go to step/ })
      .first()
      .click();
    await expect(toolbar()).toContainText("behind the live edge");
    await expect(region("Data")).toContainText("Steps / Main / Prep");
  }

  // Two tests, each from a run of its own (within the CI test budget).
  it("drives Run control at the live edge, and moves the cursor behind it", async () => {
    await behindTheEdge();
    // behind the edge a step moves the cursor only
    await button("Step into").click();
    await expect(region("Data")).toContainText("Inner / A");
    await expect(toolbar()).toContainText("behind the live edge");
    await button("Back").click();
    await expect(region("Data")).toContainText("Main / Prep");
  });

  it("goes live again from behind the edge, and runs the run to its end", async () => {
    await behindTheEdge();
    // Continue goes live; Continue again runs the run to its end
    await button("Continue").click();
    await expect(toolbar()).toContainText("live, paused");
    await button("Continue").click();
    await expect(toolbar()).toContainText("finished: read-only");
  });

  it("stops at a breakpoint, shows watches, and evaluates the console", async () => {
    await start("Steps", true);
    const bps = region("Breakpoints");
    await bps.getByLabel("Kind").selectOption("state");
    await bps.getByLabel("Target").fill("B");
    await bps.getByRole("button", { name: "Add" }).click();
    await expect(bps).toContainText("state B");
    const watches = region("Watches");
    await watches.getByLabel("Expression").fill("state");
    await watches.getByRole("button", { name: "Add" }).click();
    await expect(watches).toContainText('"Prep"');
    await button("Continue").click();
    await expect(toolbar()).toContainText("stopped: breakpoint");
    await expect(watches).toContainText('"B"');
    const query = region("Query console");
    await query.getByLabel("Expression").fill("size(path)");
    await query.getByRole("button", { name: "Run" }).click();
    await expect(query).toContainText("root: 4");
  });

  it("answers a run's request from the debugger, and the run goes on", async () => {
    await start("Hello", false);
    const requests = page.getByRole("region", { name: "Requests" });
    await expect(requests).toContainText("Say hello?");
    await requests.getByRole("checkbox", { name: "Loud" }).check();
    await requests.getByRole("button", { name: "Submit" }).click();
    await expect(toolbar()).toContainText("finished: read-only");
  });

  it("downloads an instance's files as they were at a history entry", async () => {
    // statewalker/statewalker-fsm#360: Notes writes notes.md twice, a draft and then the final.
    await start("Notes", false);
    await expect(toolbar()).toContainText("finished: read-only");
    await page.getByRole("tab", { name: "Event log" }).click();
    const writes = region("History").locator("li[data-type='write']");
    await soon.count(writes, 2);
    for (const [i, notes] of [
      [0, "draft"],
      [1, "final"],
    ] as const) {
      const download = page.waitForEvent("download");
      await writes
        .nth(i)
        .getByRole("button", { name: "Download files at this entry (root)" })
        .click();
      const saved = await download;
      const stamp = await writes.nth(i).getAttribute("data-stamp");
      baseExpect(saved.suggestedFilename()).toMatch(new RegExp(`-root-${stamp}\\.zip$`));
      const files = await archiveFiles("zip", await downloadedBytes(saved));
      baseExpect(files["root/data/notes.md"]).toBe(`# Notes\n\n${notes}\n`);
    }
  });

  // In the browser the reload starts the page's Worker cold (OPFS, the library), longer than a
  // CI test's time budget: there it runs only when asked (`FSM_E2E_FULL=1`).
  const restarting = name !== "browser" || process.env.FSM_E2E_FULL ? it : it.skip;

  restarting(
    "reopens a run left waiting after its engine restarted, and the run goes on",
    async () => {
      await start("Hello", false);
      const requests = page.getByRole("region", { name: "Requests" });
      await expect(requests).toContainText("Say hello?");
      // The browser's engine restarts with the page; a host's engine restarts on its own.
      await runtime.restart();
      await page.reload();
      await expect(toolbar()).toContainText("live");
      await requests.getByRole("button", { name: "Submit" }).click();
      await expect(toolbar()).toContainText("finished: read-only");
    },
  );

  it("restarts from the cursor: the alternative run opens, live", async () => {
    await start("Steps", false);
    await expect(toolbar()).toContainText("finished: read-only");
    const original = page.url();
    await button("Back").click();
    await expect(toolbar()).toContainText("finished: read-only, at");
    await button("Restart from here").click();
    await expect(page).not.toHaveURL(original);
    await expect(page).toHaveURL(/#run=/);
    await expect(toolbar()).toContainText(/live|finished: read-only$/);
    await expect(targetSelect().locator("option:checked")).toHaveText(/Steps .+\(/);
  });

  // A test per command: each starts and ends a run of its own (within the CI test budget).
  it("cancels a live run", async () => {
    await start("Steps", true);
    await button("Cancel").click();
    await expect(toolbar()).toContainText("finished: read-only");
    await expect(targetSelect().locator("option:checked")).toContainText("cancelled");
  });

  it("terminates a live run", async () => {
    await start("Steps", true);
    await button("Terminate").click();
    await expect(toolbar()).toContainText("finished: read-only");
    await expect(targetSelect().locator("option:checked")).toContainText("terminated");
    await expect(button("Terminate")).toBeDisabled();
  });

  it("opens finished runs read-only, after a reload too", async () => {
    await start("Steps", false);
    await expect(toolbar()).toContainText("finished: read-only");
    await page.reload();
    await expect(toolbar()).toContainText("finished: read-only");
    await expect(button("Pause")).toBeDisabled();
    await expect(region("Breakpoints").getByRole("button", { name: "Add" })).toBeDisabled();
    await expect(region("Held events").getByRole("button", { name: "Force" })).toBeDisabled();
  });

  // Apart from the test above, from a run of its own (within the CI test budget).
  it("moves the cursor of a finished run with the commands, after a reload too", async () => {
    await start("Steps", false);
    await expect(toolbar()).toContainText("finished: read-only");
    await page.reload();
    await expect(toolbar()).toContainText("finished: read-only");
    await button("Back").click();
    await expect(toolbar()).toContainText("finished: read-only, at");
  });

  it("shows a run's sub-processes in the run tree, and the picked one's data", async () => {
    await start("Trio", false);
    const tree = region("Run tree");
    await expect(tree).toContainText(/Item ×3: 3 done/);
    await tree.getByRole("button", { name: "Expand" }).click();
    await expect(tree.locator("[data-group] [data-instance]")).toHaveCount(3);
    await tree.getByRole("button", { name: /^root\.1 / }).click();
    await expect(region("Data")).toContainText("root.1 (Item)");
  });

  it("groups a run's many sub-processes in the run tree and the timeline", async () => {
    // Crowd: 24 items, more tracks than the timeline shows (20).
    await start("Crowd", false);
    const tree = region("Run tree");
    await soon.text(tree, /Item ×24: 24 done/);
    const group = tree.locator("[data-group]");
    await group.getByRole("button", { name: "Expand" }).click();
    await soon.count(tree.locator("[data-group] [data-instance]"), 24);
    await group.getByRole("button", { name: "Collapse" }).first().click();
    await soon.count(tree.locator("[data-group] [data-instance]"), 0);
    // the timeline (a window of the last entries) sums the items' tracks up per group
    await soon.text(
      region("Timeline").getByRole("list", { name: "Grouped tracks" }),
      /Item ×\d+ in Spread/,
    );
    await expect(region("Timeline").locator("[data-track^='root.']")).toHaveCount(0);
  });

  // Big numbers (120 items, 6 s in the browser) run only when asked (`FSM_E2E_FULL=1`,
  // `pnpm test:e2e:full`): CI keeps each test within its time budget (statewalker-root#775);
  // the test above groups a smaller run, and the paging itself is unit-tested in fsm.process
  // (test/debug/run-tree.test.ts).
  const atScale = process.env.FSM_E2E_FULL ? it : it.skip;

  atScale("shows a run at scale as a grouped run tree that expands a page at a time", async () => {
    await start("Batch", false);
    const tree = region("Run tree");
    await expect(tree).toContainText(/Item ×120: 120 done/, { timeout: 60_000 });
    const group = tree.locator("[data-group]");
    await group.getByRole("button", { name: "Expand" }).click();
    await expect(tree.locator("[data-group] [data-instance]")).toHaveCount(100);
    await tree.getByRole("button", { name: "Next members" }).click();
    await expect(tree.locator("[data-group] [data-instance]")).toHaveCount(20);
    await group.getByRole("button", { name: "Collapse" }).first().click();
    await expect(tree.locator("[data-group] [data-instance]")).toHaveCount(0);
    // the timeline (a window of the last entries) sums the items' tracks up per group
    await expect(region("Timeline").getByRole("list", { name: "Grouped tracks" })).toContainText(
      /Item ×\d+ in Spread/,
    );
    await expect(region("Timeline").locator("[data-track^='root.']")).toHaveCount(0);
  });

  it("places each panel in a tab of its own, all following the picked state", async () => {
    await start("Trio", false);
    await page.getByLabel("Layout").selectOption("tabs");
    await expect(page).toHaveURL(/layout=tabs/);
    await page.getByRole("tab", { name: "Run tree" }).click();
    const tree = region("Run tree");
    await expect(tree).toContainText(/Item ×3/);
    await tree.getByRole("button", { name: "Expand" }).click();
    await tree.getByRole("button", { name: /^root\.2 / }).click();
    await page.getByRole("tab", { name: "Data", exact: true }).click();
    await expect(region("Data")).toContainText("root.2 (Item)");
    await page.getByRole("tab", { name: "State chart" }).click();
    await expect(region("State chart").locator("[data-process='Item']")).toBeVisible();
  });

  it("builds every control from the shared components: a definition's Start form", async () => {
    // Hello's parameters: a text, a boolean and a choice
    await soon.count(page.getByRole("option", { name: "Hello (definition)" }), 1);
    await targetSelect().selectOption({ label: "Hello (definition)" });
    await soon.text(toolbar(), /no run yet/);
    await expect(toolbar().getByRole("checkbox", { name: "Loud" })).toBeVisible();
    await expect(toolbar().getByRole("combobox", { name: "Greeting" })).toBeVisible();
    expect(await foreignControls(page)).toEqual([]);
  });

  it("builds every control from the shared components: a paused run's panels, filled", async () => {
    await start("Steps", true);
    await soon.text(region("Run tree"), /root/);
    // a watch, a breakpoint and a query: their rows have controls of their own
    const watches = region("Watches");
    await watches.getByLabel("Expression").fill("state");
    await watches.getByRole("button", { name: "Add" }).click();
    await expect(watches.getByRole("button", { name: "Remove state" })).toBeVisible();
    const bps = region("Breakpoints");
    await bps.getByLabel("Target").fill("B");
    await bps.getByRole("button", { name: "Add" }).click();
    await expect(bps.getByRole("checkbox")).toBeVisible();
    const query = region("Query console");
    await query.getByLabel("Expression").fill("size(path)");
    await query.getByRole("button", { name: "Run" }).click();
    await soon.text(query, /size\(path\)/);
    expect(await foreignControls(page)).toEqual([]);
    await page.getByRole("tab", { name: "Event log" }).click();
    expect(await foreignControls(page)).toEqual([]);
    await page.getByLabel("Layout").selectOption("tabs");
    await page.getByRole("tab", { name: "Breakpoints" }).click();
    expect(await foreignControls(page)).toEqual([]);
  });

  it("builds every control from the shared components: a grouped run, and a narrow page", async () => {
    await start("Crowd", false);
    const tree = region("Run tree");
    await soon.text(tree, /Item ×24: 24 done/);
    await tree.locator("[data-group]").getByRole("button", { name: "Expand" }).click();
    await soon.count(tree.locator("[data-group] [data-instance]"), 24);
    expect(await foreignControls(page)).toEqual([]);
    // below 768 px: one panel at a time, picked from a list
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.getByRole("combobox", { name: "Panel" })).toBeVisible();
    expect(await foreignControls(page)).toEqual([]);
  });

  // The themes do not depend on the engine: one runtime shows them.
  const browserOnly = name === "browser" ? it : it.skip;

  browserOnly("draws the light theme in a light colour scheme", async () => {
    await expectLightTheme(page);
  });

  browserOnly("draws the dark theme in a dark colour scheme, unless Light is picked", async () => {
    await expectDarkTheme(page);
  });
});
