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
  await page.locator(".leaflet-container").nth(1).waitFor();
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
const a2uiMap = "#col-a2ui .leaflet-container";

try {
  const p1 = await open("");
  const p2 = await open("?page=2");
  await shot(p1, "01-initial.png");

  // 2. pan and zoom the React map on page 1: the A2UI map and page 2 follow
  await drag(p1, reactMap, -180, 90);
  await p1.locator("#col-react .leaflet-control-zoom-in").click();
  await shot(p1, "02-panned-page1.png");
  await shot(p2, "02-panned-page2.png");

  // 3. unlink page 1's A2UI map, give it a local view, then move the shared view from page 2
  await p1.locator("#col-a2ui .follow input").uncheck();
  await p1.locator("#col-a2ui .leaflet-control-zoom-out").click();
  await p1.waitForTimeout(400);
  await p1.locator("#col-a2ui .leaflet-control-zoom-out").click();
  await drag(p2, reactMap, 160, -60);
  await shot(p1, "03-unlinked-page1.png");
  await p1.locator("#col-a2ui .follow input").check();

  // 4. pick a point on the A2UI map: the React form's lat/lng are filled
  const box = await p1.locator(a2uiMap).boundingBox();
  await p1.mouse.click(box.x + box.width * 0.62, box.y + box.height * 0.42);
  await shot(p1, "04-picked-page1.png");

  // 5. submit from page 1's React form without a name: refused, shown to that subscriber only
  await p1.locator("#col-react button", { hasText: "Submit" }).click();
  await shot(p1, "05-refused-page1.png");
  await shot(p2, "05-refused-page2.png");

  // 6. fill the name on page 1's A2UI form, the description on page 2's React form, submit on page 2
  await p1
    .locator("#col-a2ui label.field", { hasText: "Name" })
    .locator("input")
    .fill("Riverside picnic spot");
  await p2.locator("#col-react textarea").fill("Shady bank by the river");
  await p2.waitForTimeout(400);
  await p2.locator("#col-react button", { hasText: "Submit" }).click();
  await shot(p1, "06-result-page1.png");
  await shot(p2, "06-result-page2.png");
} finally {
  await browser.close();
  await server.close();
}
if (errors.length) {
  console.error("page errors:", errors);
  process.exitCode = 1;
}
