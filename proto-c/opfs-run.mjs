// usage: node opfs-run.mjs depth siblings chunk steps every gc
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";
const [depth, siblings, chunk, steps, every, g] = process.argv.slice(2).map((x, i) => (i < 5 ? +x : x));
const root = new URL("./out-opfs/", import.meta.url).pathname;
const srv = http.createServer((req, res) => {
  const f = path.join(root, req.url === "/" ? "index.html" : req.url);
  if (!fs.existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { "content-type": f.endsWith(".js") ? "text/javascript" : "text/html" });
  res.end(fs.readFileSync(f));
}).listen(0);
const port = srv.address().port;
const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome", headless: true, args: ["--no-sandbox"] });
const page = await browser.newPage();
page.on("console", (m) => m.type() === "error" && console.error(m.text()));
await page.goto(`http://localhost:${port}/`);
await page.waitForFunction(() => window.ready === true);
const out = process.env.PROBE ? await page.evaluate((n) => window.probe(n), +process.env.PROBE) : await page.evaluate((a) => window.bench(a), { depth, siblings, chunk, steps, every, doGc: g === "gc" });
console.log(JSON.stringify(out));
await browser.close();
srv.close();
