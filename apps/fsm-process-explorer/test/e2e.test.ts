// End-to-end: the built explorer in Chromium, its engine on each runtime (test/runtimes.ts): the
// page's Worker on OPFS, or a Node host over a WebSocket. Each test has its own browser context
// (its own OPFS) and its own engine.

import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { gunzipSync, inflateRawSync } from "node:zlib";
import { type Browser, expect as baseExpect, type Page } from "playwright/test";
import { afterAll, afterEach, beforeAll, beforeEach, describe, inject, it } from "vitest";
import { prepareRuntime, RUNTIMES, type Runtime, startRuntime } from "./runtimes.ts";
import { connectBrowser, STEP_MS, stepRetry } from "./shared-browser.ts";
import { expectDarkTheme, expectLightTheme } from "./themes.ts";

/** An archive's regular files as text, by path (zip: stored or deflated; tar.gz). */
async function archiveFiles(format: "zip" | "tar.gz", bytes: Uint8Array) {
  const files: Record<string, string> = {};
  const text = (b: Uint8Array) => new TextDecoder().decode(b);
  if (format === "tar.gz") {
    const tar = gunzipSync(bytes);
    for (let at = 0; at + 512 <= tar.length; ) {
      const header = tar.subarray(at, at + 512);
      if (header.every((b) => b === 0)) break;
      const name = text(header.subarray(0, 100)).replace(/\0.*$/s, "");
      const size = Number.parseInt(
        text(header.subarray(124, 136)).replace(/\0.*$/s, "").trim() || "0",
        8,
      );
      const type = String.fromCharCode(header[156] || 0x30);
      if (type === "0") files[name] = text(tar.subarray(at + 512, at + 512 + size));
      at += 512 + Math.ceil(size / 512) * 512;
    }
    return files;
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  for (let at = 0; view.getUint32(at, true) === 0x04034b50; ) {
    const flags = view.getUint16(at + 6, true);
    const method = view.getUint16(at + 8, true);
    let size = view.getUint32(at + 18, true);
    const nameLength = view.getUint16(at + 26, true);
    const start = at + 30 + nameLength + view.getUint16(at + 28, true);
    const name = text(bytes.subarray(at + 30, at + 30 + nameLength));
    // A data descriptor (a streamed entry) is not used for files this small.
    if (flags & 8) throw new Error(`${name}: an entry with a data descriptor`);
    const data = bytes.subarray(start, start + size);
    if (!name.endsWith("/")) files[name] = text(method === 8 ? inflateRawSync(data) : data);
    at = start + size;
    size = 0;
  }
  return files;
}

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

// Each test starts clean (its own runtime and page): a step that timed out is retried once.
describe.each(RUNTIMES)("the explorer, its engine on %s", { retry: stepRetry }, (name) => {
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
    // Downloads take the Blob path: headless Chromium has showSaveFilePicker, but its picker
    // cancels at once, without a person to choose a file (statewalker/statewalker-fsm#359).
    await page.addInitScript(() => {
      delete (window as { showSaveFilePicker?: unknown }).showSaveFilePicker;
    });
    await page.goto(runtime.url);
  });

  it("lists the library and starts a process from a form generated from its parameter schema", async () => {
    await expect(library().getByText("Claim an expense", { exact: false })).toBeVisible();
    await expect(library().getByRole("button", { name: "Start Hello" })).toBeVisible();
    // an empty required parameter is refused
    await library().getByRole("button", { name: "Start Expense" }).click();
    await library().getByRole("button", { name: "Start", exact: true }).click();
    await expect(library().getByRole("alert")).toContainText(/Employee/i);
    await startExpense();
    // the runs list shows it with its open request
    const row = runs().locator("tr[data-run]");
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
    await expect(preview.frameLocator("iframe").locator("h1")).toHaveText("Train to Basel");
    await expect(preview.getByRole("link", { name: "Download" })).toHaveAttribute(
      "download",
      "summary.md",
    );
    await preview.getByRole("button", { name: "Close" }).click();

    // approval
    await requests().getByRole("radio", { name: "approve" }).check();
    await requests().getByRole("button", { name: "Submit" }).click();
    await expect(run().getByTestId("run-status")).toHaveText("completed");
    await expect(runs().locator("tr[data-run]")).toContainText("completed");

    // the instance's files download as one archive the engine makes on the fly (#649)
    const root = process.getByTestId("instance-download").first();
    for (const format of ["zip", "tar.gz"] as const) {
      const download = page.waitForEvent("download");
      await root.getByRole("button", { name: `Download files (${format})` }).click();
      const saved = await download;
      baseExpect(saved.suggestedFilename()).toMatch(
        new RegExp(`-root\\.${format.replace(".", "\\.")}$`),
      );
      // The shared browser is remote: the download is copied here first.
      const dir = await mkdtemp(join(tmpdir(), "fsm-download-"));
      const file = join(dir, saved.suggestedFilename());
      await saved.saveAs(file);
      const files = await archiveFiles(format, await readFile(file));
      await rm(dir, { recursive: true, force: true });
      baseExpect(files["root/inputs/receipt/receipt.txt"]).toBe("Basel 42.50");
      baseExpect(files["root/data/summary.md"]).toContain("Train to Basel");
    }
  });

  it("downloads an ended run's files once its views are gone (a restart)", async () => {
    // statewalker/statewalker-fsm#389: they downloaded only while the engine advanced the run.
    await startExpense();
    await requests().getByLabel(/Title/).fill("Taxi");
    await requests()
      .getByLabel(/Amount/)
      .fill("12");
    await requests().getByRole("button", { name: "Submit" }).click();
    // No receipt: the request is declined, and the claim goes to approval (its summary written).
    await requests()
      .getByLabel(/Reason/)
      .fill("None");
    await requests().getByRole("button", { name: "Decline" }).click();
    await requests().getByRole("radio", { name: "approve" }).check();
    await requests().getByRole("button", { name: "Submit" }).click();
    await expect(run().getByTestId("run-status")).toHaveText("completed");
    // The engine starts again (the browser's with the page): the ended run has no views now.
    await runtime.restart();
    await page.reload();
    const row = runs().locator("tr[data-run]");
    await expect(row).toContainText("completed");
    await row.getByRole("button", { name: /^Open run/ }).click();
    const process = run().getByRole("tabpanel", { name: "Process" });
    const download = page.waitForEvent("download");
    await process
      .getByTestId("instance-download")
      .first()
      .getByRole("button", { name: "Download files (zip)" })
      .click();
    const saved = await download;
    // The shared browser is remote: the download is copied here first.
    const dir = await mkdtemp(join(tmpdir(), "fsm-download-"));
    const file = join(dir, saved.suggestedFilename());
    await saved.saveAs(file);
    const files = await archiveFiles("zip", await readFile(file));
    await rm(dir, { recursive: true, force: true });
    baseExpect(files["root/data/summary.md"]).toContain("Taxi");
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
    await expect(process.locator("[data-instance]")).toHaveCount(3);
    await expect(process.locator("[data-instance^='root.']")).toHaveCount(2);
    await expect(requests().getByText("Say hello?")).toHaveCount(2);
    await requests().getByRole("checkbox", { name: "Loud" }).first().check();
    await requests().getByRole("button", { name: "Submit" }).first().click();
    await expect(requests().getByText("Say hello?")).toHaveCount(1);
    await expect(process.locator("[data-instance] [data-status='completed']")).toHaveCount(1);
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
    await expect(runs().locator("tr[data-run]")).toContainText("terminated");
  });

  it("keeps its runs across a reload", async () => {
    await startExpense();
    await run().getByRole("button", { name: "Cancel the run" }).click();
    await expect(run().getByTestId("run-status")).toHaveText("cancelled");
    await page.reload();
    await expect(runs().locator("tr[data-run]")).toContainText("cancelled");
  });

  it("resumes the runs left running by a restart, so their requests can be answered", async () => {
    await startExpense();
    // The browser's engine restarts with the page; a host's engine restarts on its own.
    await runtime.restart();
    await page.reload();
    const row = runs().locator("tr[data-run]");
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
      const otherRow = other.getByRole("region", { name: "Runs" }).locator("tr[data-run]");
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
        .locator("tr[data-run]")
        .getByRole("button", { name: /^Open run/ })
        .click();
      await expect(run().getByRole("button", { name: "Cancel the run" })).toBeVisible();
      await expect(requests().getByLabel(/Title/)).toBeVisible();
    },
  );

  browserOnly("shows one surface at a time below 768 px, and a run once it opens", async () => {
    await page.setViewportSize({ width: 390, height: 844 });
    const surfaces = page.getByRole("navigation", { name: "Explorer surfaces" });
    const pane = (name: string) => surfaces.getByRole("radio", { name, exact: true });
    await expect(library().getByRole("button", { name: "Start Expense" })).toBeVisible();
    await expect(runs()).toBeHidden();
    await expect(run()).toBeHidden();
    await pane("Runs").click();
    await expect(runs()).toBeVisible();
    await expect(library()).toBeHidden();
    // a refused Start opens no run: the Library stays, with the refusal in view
    await pane("Library").click();
    await library().getByRole("button", { name: "Start Expense" }).click();
    await library().getByRole("button", { name: "Start", exact: true }).click();
    await expect(library().getByRole("alert")).toContainText(/Employee/i);
    await expect(run()).toBeHidden();
    // an accepted one opens its run, which the explorer shows
    await startExpense();
    await expect(library()).toBeHidden();
    await expect(pane("Run")).toHaveAttribute("aria-checked", "true");
  });

  browserOnly("draws the light theme in a light colour scheme", async () => {
    await expectLightTheme(page);
  });

  browserOnly("draws the dark theme in a dark colour scheme, unless Light is picked", async () => {
    await expectDarkTheme(page);
  });
});
