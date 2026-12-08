// PROTOTYPE - throwaway. Starts the dev server, drives two pages with Playwright and writes PNGs
// to screenshots/.   node scripts/screenshots.mjs

import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { startDevServer } from "./dev.mjs";

const { chromium } = createRequire(import.meta.url)("playwright");
const out = join(dirname(fileURLToPath(import.meta.url)), "..", "screenshots");
mkdirSync(out, { recursive: true });

const server = await startDevServer({ port: 5318 });
const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 1600, height: 900 },
  deviceScaleFactor: 1,
});
const errors = [];
const open = async (query) => {
  const page = await context.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(`${server.url}${query}`);
  await page.locator("#col-react .leaflet-container").waitFor();
  await page.waitForTimeout(800);
  return page;
};
const shot = async (page, name) => {
  await page.waitForTimeout(700);
  await page.screenshot({ path: join(out, name) });
  console.log("wrote", name);
};
const drag = async (page, selector, dx, dy) => {
  const box = await page.locator(selector).boundingBox();
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  for (let i = 1; i <= 12; i++) {
    await page.mouse.move(x + (dx * i) / 12, y + (dy * i) / 12);
    await page.waitForTimeout(25);
  }
  await page.mouse.up();
};
const reactMap = "#col-react .leaflet-container";

try {
  const p1 = await open("");
  const p2 = await open("?page=2");
  await shot(p1, "01-initial-page1.png");
  await shot(p2, "01-initial-page2.png");

  // pan and zoom page 1's React map: page 1's CLI and page 2 (React, CLI) follow
  await drag(p1, reactMap, -110, 50);
  await p1.locator("#col-react .leaflet-control-zoom-in").click();
  await shot(p1, "02-pan-page1.png");
  await shot(p2, "02-pan-followed-page2.png");

  // refusals reach their sender only: page 1 submits an empty form (invalid), page 1's agent
  // tries to move the map (not-writable); page 2 shows neither
  await p1.locator("#col-react button", { hasText: "Submit" }).click();
  await p1.locator("#col-agent button", { hasText: "Try to move the map" }).click();
  await shot(p1, "03-refusals-page1.png");
  await shot(p2, "03-no-refusals-page2.png");

  // page 2's React form: "Reset view" (an action the app maps onto the map's view)
  await p2.locator("#col-react button", { hasText: "Reset view" }).click();
  await p2.waitForTimeout(500);

  // page 2's agent fills the form from A2UI alone and submits it: every renderer shows the result
  await p2.locator("#col-agent button", { hasText: "Run agent" }).click();
  await p2.waitForTimeout(1200);
  await shot(p2, "04-agent-submitted-page2.png");
  await shot(p1, "04-agent-submitted-page1.png");
} finally {
  await browser.close();
  await server.close();
}
if (errors.length) {
  console.error("page errors:", errors);
  process.exitCode = 1;
}
