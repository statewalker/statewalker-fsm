// End-to-end: the built explorer in Chromium, its engine on each runtime (test/runtimes.ts): the
// page's Worker on OPFS, or a Node host over a WebSocket. Each test has its own browser context
// (its own OPFS) and its own engine.

import { type Browser, expect as baseExpect, type Page } from "playwright/test";
import { afterAll, afterEach, beforeAll, beforeEach, describe, inject, it } from "vitest";
import { prepareRuntime, RUNTIMES, type Runtime, startRuntime } from "./runtimes.ts";
import { connectBrowser } from "./shared-browser.ts";

// Under 2.5 s, Playwright polls an assertion's or an action's locator every 100 ms; from 2.5 s on,
// every 500 ms after its first 270 ms, so a step ready at 300 ms took 770 ms, and the CellB runtimes'
// slower steps pushed a test over the 3 s limit (statewalker/statewalker-fsm#329). A step that
// needs longer leaves its test over that limit anyway (vitest.test-budget.ts).
const STEP_MS = 2_400;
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

const library = () => page.getByRole("complementary", { name: "Library" });
const runs = () => page.getByRole("region", { name: "Runs" });
const run = () => page.getByRole("main", { name: "Run" });
const requests = () => run().getByRole("region", { name: "Requests" });

async function startExpense(employee = "Ada") {
  await library().getByRole("button", { name: "Start Expense" }).click();
  await library()
    .getByLabel(/Employee/)
    .fill(employee);
  await library().getByRole("radio", { name: "USD" }).check();
  await library().getByRole("checkbox", { name: "Urgent" }).check();
  await library().getByRole("button", { name: "Start", exact: true }).click();
  await expect(run().getByTestId("run-status")).toHaveText("running");
}

describe.each(RUNTIMES)("the explorer, its engine on %s", (name) => {
  /** A test of the browser runtime only (its OPFS, its Web Locks between tabs). */
  const browserOnly = name === "browser" ? it : it.skip;

  beforeAll(() => prepareRuntime(name, outdir, { browser }));

  beforeEach(async () => {
    // The runtime makes the test's browser context: cellb-browser runs the engine in a tab of it.
    const started = await startRuntime(name, outdir, { browser });
    runtime = started;
    page = await started.context.newPage();
    page.setDefaultTimeout(STEP_MS);
    errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(runtime.url);
  });

  it("lists the library and starts a process from a form generated from its parameter schema", async () => {
    await expect(library().getByText("Claim an expense", { exact: false })).toBeVisible();
    await expect(library().getByRole("button", { name: "Start Hello" })).toBeVisible();
    // an empty required parameter is refused
    await library().getByRole("button", { name: "Start Expense" }).click();
    await library().getByRole("button", { name: "Start", exact: true }).click();
    await expect(
      library().getByRole("alert").or(library().locator(".sw-tone-error")),
    ).toContainText(/Employee/i);
    await startExpense();
    // the runs list shows it with its open request
    const row = runs().locator("tr.fsm-run");
    await expect(row).toHaveCount(1);
    await expect(row).toContainText("running");
    await expect(row).toContainText("Describe the expense");
  });

  it("answers requests of every kind: questions, files, approval, with a file preview", async () => {
    await startExpense();
    const process = run().getByRole("tabpanel", { name: "Process" });
    await expect(process.getByLabel("Active states")).toContainText("Describe");

    // questions: text, number, choice
    await requests().getByLabel(/Title/).fill("Train to Basel");
    await requests()
      .getByLabel(/Amount/)
      .fill("42.5");
    await requests().getByRole("radio", { name: "travel" }).check();
    await requests().getByRole("button", { name: "Submit" }).click();
    await expect(process.getByLabel("Active states")).toContainText("Attach");

    // files: a type the request does not accept is refused before anything is sent
    let chooser = page.waitForEvent("filechooser");
    await requests()
      .getByRole("button", { name: /^Upload/ })
      .click();
    await (await chooser).setFiles({
      name: "tool.exe",
      mimeType: "application/octet-stream",
      buffer: Buffer.from("MZ"),
    });
    await expect(requests().getByRole("status")).toContainText("not accepted");
    // an accepted one is uploaded over the Worker's transfer streams and submitted
    chooser = page.waitForEvent("filechooser");
    await requests()
      .getByRole("button", { name: /^Upload/ })
      .click();
    await (await chooser).setFiles({
      name: "receipt.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("Basel 42.50"),
    });
    await expect(requests().getByRole("status")).toContainText("done");
    await requests().getByRole("button", { name: "Submit" }).click();
    await expect(process.getByLabel("Active states")).toContainText("Approve");

    // the summary the run shows opens in a sandboxed preview
    await requests().getByRole("button", { name: "Open" }).click();
    const preview = requests().getByRole("dialog", { name: /summary\.md/ });
    await expect(preview).toBeVisible();
    const frame = preview.locator("iframe");
    await expect(frame).toHaveAttribute("sandbox", "");
    await expect(page.frameLocator(".sw-preview iframe").locator("h1")).toHaveText(
      "Train to Basel",
    );
    await expect(preview.getByRole("link", { name: "Download" })).toHaveAttribute(
      "download",
      "summary.md",
    );
    await preview.getByRole("button", { name: "Close" }).click();

    // approval
    await requests().getByRole("radio", { name: "approve" }).check();
    await requests().getByRole("button", { name: "Submit" }).click();
    await expect(run().getByTestId("run-status")).toHaveText("completed");
    await expect(runs().locator("tr.fsm-run")).toContainText("completed");
  });

  it("declines a request with a reason", async () => {
    await startExpense("Bob");
    await requests()
      .getByLabel(/Reason/)
      .fill("Not mine");
    await requests().getByRole("button", { name: "Decline" }).click();
    await expect(run().getByTestId("run-status")).toHaveText("completed");
  });

  it("shows a run's sub-processes, each with its own request to answer", async () => {
    await library().getByRole("button", { name: "Start Pair" }).click();
    await library().getByRole("button", { name: "Start", exact: true }).click();
    await expect(run().getByTestId("run-status")).toHaveText("running");
    const process = run().getByRole("tabpanel", { name: "Process" });
    await expect(process.locator(".fsm-instance")).toHaveCount(3);
    await expect(process.locator(".fsm-instance[data-instance^='root.']")).toHaveCount(2);
    await expect(requests().getByText("Say hello?")).toHaveCount(2);
    await requests().getByRole("checkbox", { name: "Loud" }).first().check();
    await requests().getByRole("button", { name: "Submit" }).first().click();
    await expect(requests().getByText("Say hello?")).toHaveCount(1);
    await expect(process.locator(".fsm-instance .fsm-status-completed")).toHaveCount(1);
  });

  it("shows a run in the graph view, its active state highlighted", async () => {
    await startExpense();
    await run().getByRole("tab", { name: "Graph" }).click();
    const graph = run().getByRole("tabpanel", { name: "Graph" });
    await expect(graph.locator("svg").first()).toBeVisible();
    await expect(graph.locator("[data-path]")).toHaveAttribute("data-path", "Expense/Describe");
    await expect(
      graph.locator(".state--active").filter({ hasText: "Describe" }).first(),
    ).toBeVisible();
  });

  browserOnly("keeps no git reflog in its run repositories", async () => {
    await startExpense();
    await run().getByRole("button", { name: "Cancel the run" }).click();
    await expect(run().getByTestId("run-status")).toHaveText("cancelled");
    // Each run repository on OPFS: its .git, and whether git's reflog (.git/logs) is there.
    const repositories = await page.evaluate(async () => {
      const found: Array<{ run: string; git: boolean; logs: boolean }> = [];
      const root = await navigator.storage.getDirectory();
      const runs = await root.getDirectoryHandle("runs");
      for await (const [name, handle] of runs.entries()) {
        if (handle.kind !== "directory") continue;
        const names: string[] = [];
        try {
          const git = await handle.getDirectoryHandle(".git");
          for await (const [entry] of git.entries()) names.push(entry);
          found.push({ run: name, git: true, logs: names.includes("logs") });
        } catch {
          found.push({ run: name, git: false, logs: false });
        }
      }
      return found;
    });
    baseExpect(repositories.length).toBeGreaterThan(0);
    for (const repository of repositories) {
      baseExpect(repository).toEqual({ run: repository.run, git: true, logs: false });
    }
  });

  it("terminates a run", async () => {
    await startExpense();
    await run().getByRole("button", { name: "Terminate the run" }).click();
    await expect(run().getByTestId("run-status")).toHaveText("terminated");
    await expect(run().getByRole("button", { name: "Terminate the run" })).toHaveCount(0);
    await expect(runs().locator("tr.fsm-run")).toContainText("terminated");
  });

  it("keeps its runs across a reload", async () => {
    await startExpense();
    await run().getByRole("button", { name: "Cancel the run" }).click();
    await expect(run().getByTestId("run-status")).toHaveText("cancelled");
    await page.reload();
    await expect(runs().locator("tr.fsm-run")).toContainText("cancelled");
  });

  it("resumes the runs left running by a restart, so their requests can be answered", async () => {
    await startExpense();
    // The browser's engine restarts with the page; a host's engine restarts on its own.
    await runtime.restart();
    await page.reload();
    const row = runs().locator("tr.fsm-run");
    await expect(row).toContainText("running");
    await row.getByRole("button", { name: /^Open run/ }).click();
    // The engine resumed it at start: it is live again, its open request answerable.
    await expect(run().getByRole("button", { name: "Cancel the run" })).toBeVisible();
    await requests().getByLabel(/Title/).fill("Train to Basel");
    await requests()
      .getByLabel(/Amount/)
      .fill("42.5");
    await requests().getByRole("radio", { name: "travel" }).check();
    await requests().getByRole("button", { name: "Submit" }).click();
    const process = run().getByRole("tabpanel", { name: "Process" });
    await expect(process.getByLabel("Active states")).toContainText("Attach");
  });

  browserOnly(
    "skips a run another tab advances, and resumes it once that tab is gone",
    async () => {
      await startExpense();
      // A second tab of the same origin: the first tab's Worker holds the run's Web Lock.
      const other = await page.context().newPage();
      other.on("pageerror", (e) => errors.push(e.message));
      await other.goto(runtime.url);
      const otherRun = () => other.getByRole("main", { name: "Run" });
      const otherRow = other.getByRole("region", { name: "Runs" }).locator("tr.fsm-run");
      await expect(otherRow).toContainText("running");
      await otherRow.getByRole("button", { name: /^Open run/ }).click();
      await expect(otherRun().getByTestId("run-status")).toHaveText("running");
      // Listed, not advanced here: no requests to answer, no cancel.
      await expect(otherRun().getByRole("button", { name: "Cancel the run" })).toHaveCount(0);
      await expect(otherRun().getByRole("region", { name: "Requests" })).toHaveCount(0);
      // The first tab still advances it.
      await expect(run().getByRole("button", { name: "Cancel the run" })).toBeVisible();

      // Closing the first tab frees the lock: the second tab's next start resumes the run.
      await page.close();
      page = other;
      await page.reload();
      await runs()
        .locator("tr.fsm-run")
        .getByRole("button", { name: /^Open run/ })
        .click();
      await expect(run().getByRole("button", { name: "Cancel the run" })).toBeVisible();
      await expect(requests().getByLabel(/Title/)).toBeVisible();
    },
  );
});
