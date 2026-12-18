// The timeline (the flame chart) in Chromium, over DocSite's registered run (fsm.process's
// examples/docsite-run.ts) on a Node host: zoomed with Ctrl + wheel and its buttons, no two labels
// on a row overlap, and the events scale. It needs a browser's layout, which happy-dom has not.
// Moved here from the debugger app's DocSite tests when the apps moved to statewalker-platform
// (statewalker/statewalker-fsm#470).
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createAgents, scriptedAdapter, singleUserPolicy } from "@statewalker/fsm.process";
import { createNodeHost, type NodeHost, serveEngine } from "@statewalker/fsm.process/node";
import { type Browser, expect as baseExpect, chromium, type Page } from "playwright/test";
import { afterAll, beforeAll, it } from "vitest";
import { WebSocketServer } from "ws";
import { DOCSITE_OWNER, seedDocSiteRun } from "../../../fsm.process/examples/docsite-run.ts";
import { buildPage } from "./page/build.ts";

const expect = baseExpect.configure({ timeout: 20_000 });
const WIDTH = 1600;

let dir: string;
let host: NodeHost;
let server: Awaited<ReturnType<typeof serveEngine>>;
let webSockets: WebSocketServer;
let url: string;
let browser: Browser;
let page: Page;
const errors: string[] = [];

beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), "fsm-view-e2e-"));
  const app = await buildPage(join(dir, "app"));
  const home = join(dir, "home");
  await seedDocSiteRun(home);
  // The host resumes the runs it finds running at start: the seeded scenarios.
  host = await createNodeHost({
    home,
    actor: DOCSITE_OWNER,
    policy: singleUserPolicy(DOCSITE_OWNER),
    resumeRuns: true,
    agents: (loader, { recorded }) =>
      createAgents({
        adapters: { scripted: scriptedAdapter({ loader }), recorded },
        default: "scripted",
      }),
  });
  webSockets = new WebSocketServer({ noServer: true });
  server = await serveEngine({ host, app, port: 0, webSockets, debugger: { maxTracks: 20 } });
  url = server.url.replace("127.0.0.1", "localhost");
  browser = await chromium.launch();
  page = await browser.newPage({ viewport: { width: WIDTH, height: 1000 } });
  page.on("pageerror", (e) => errors.push(e.message));
}, 120_000);

afterAll(async () => {
  await browser?.close();
  for (const client of webSockets?.clients ?? []) client.terminate();
  await server?.close();
  await host?.close();
  if (dir) await rm(dir, { recursive: true, force: true, maxRetries: 5 });
});

const region = (name: string) => page.getByRole("region", { name, exact: true });

/** Opens a run of the seeded home. */
async function open(run: string) {
  await page.goto(`${url}#run=${run}`);
  await page.reload();
  await expect(region("Run control")).toContainText(/live|finished/);
}

/** Shows the timeline in real time ("time") or one step per event ("events"). */
async function scale(to: "time" | "events") {
  const name = to === "time" ? "Real time" : "One step per event";
  await region("Timeline").getByRole("radio", { name }).click();
  await expect(region("Timeline").locator("[data-axis]")).toHaveAttribute("data-axis", to);
}

it("zooms the timeline, and no two labels on a row overlap", async () => {
  // The real run, in real time: its revision's short Gather and Draft are cut at full width.
  await open("real");
  await scale("time");
  const timeline = region("Timeline");
  const zoom = timeline.getByRole("toolbar", { name: "Timeline zoom" });
  await expect(zoom.getByRole("button", { name: "Reset zoom" })).toBeDisabled();
  // Ctrl + wheel over root.11's visits zooms around them.
  const short = timeline.locator('[data-instance="root.11"] rect').first();
  const at = await short.boundingBox();
  if (!at) throw new Error("no visit of root.11");
  await page.mouse.move(at.x + at.width / 2, at.y + at.height / 2);
  await page.keyboard.down("Control");
  for (let i = 0; i < 5; i++) await page.mouse.wheel(0, -100);
  await page.keyboard.up("Control");
  await expect(timeline.locator("[data-zoom]")).not.toHaveAttribute("data-zoom", "1");
  await expect(zoom.getByRole("button", { name: "Reset zoom" })).toBeEnabled();
  // No two labels of a row overlap (where they would, the earlier one stays), nor on the axis.
  const overlaps = await timeline.locator("text").evaluateAll((labels) => {
    const boxes = labels.map((l) => ({ name: l.textContent, r: l.getBoundingClientRect() }));
    const out: string[] = [];
    for (const [i, a] of boxes.entries()) {
      for (const b of boxes.slice(i + 1)) {
        const sameRow = Math.abs(a.r.top - b.r.top) < 2;
        if (sameRow && a.r.left < b.r.right && b.r.left < a.r.right)
          out.push(`${a.name} × ${b.name}`);
      }
    }
    return out;
  });
  baseExpect(overlaps).toEqual([]);
  await zoom.getByRole("button", { name: "Reset zoom" }).click();
  await expect(timeline.locator("[data-zoom]")).toHaveAttribute("data-zoom", "1");
  for (let i = 0; i < 3; i++) await zoom.getByRole("button", { name: "Zoom in" }).click();
  await expect(timeline.locator("[data-zoom]")).toHaveAttribute("data-zoom", "8");
  // The events scale: every two neighbouring events the same distance apart; another run opens
  // on its whole span.
  await open("scenario-recovery");
  await scale("events");
  await expect(timeline.locator("[data-zoom]")).toHaveAttribute("data-zoom", "1");
  await expect(timeline.locator("[data-axis] text").first()).toContainText("#");
  await scale("time");
  baseExpect(errors, "page errors").toEqual([]);
});
