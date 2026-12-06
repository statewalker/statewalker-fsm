// PROTOTYPE dev server on http://localhost:5391/ (PORT to change). Rebuilds when a file under src/
// changes and reloads open pages; a failed rebuild keeps the last good page and prints the error.
// It also keeps the execution logs: GET /runs lists runs/*.jsonl, GET and PUT /runs/<name> read and
// write one.
import { mkdirSync, readdirSync, readFileSync, watch, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { bundlePage, root } from "./bundle.mjs";

const port = Number(process.env.PORT ?? 5391);
const RELOAD = `<script>new EventSource("/__reload").onmessage = () => location.reload();</script>`;
const clients = new Set();
let page = "";

async function rebuild() {
  const t = Date.now();
  try {
    const html = await bundlePage({ dev: true });
    const end = html.lastIndexOf("</body>");
    page = `${html.slice(0, end)}${RELOAD}${html.slice(end)}`;
    console.log(`built in ${Date.now() - t} ms`);
    for (const res of clients) res.write("data: reload\n\n");
  } catch (error) {
    console.error(`build failed: ${error.message}`);
  }
}

let timer;
watch(`${root}src`, { recursive: true }, () => {
  clearTimeout(timer);
  timer = setTimeout(rebuild, 100);
});

await rebuild();
const RUNS = `${root}runs/`;
const LOG = /^\/runs\/([\w.-]+\.jsonl)$/;

function runs(req, res) {
  if (req.url === "/runs") {
    mkdirSync(RUNS, { recursive: true });
    const names = readdirSync(RUNS)
      .filter((n) => n.endsWith(".jsonl"))
      .sort()
      .reverse();
    res.writeHead(200, { "content-type": "application/json" });
    return res.end(JSON.stringify(names));
  }
  const name = LOG.exec(decodeURIComponent(req.url))?.[1];
  if (!name) {
    res.writeHead(400);
    return res.end("bad log name");
  }
  if (req.method === "PUT") {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => {
      mkdirSync(RUNS, { recursive: true });
      writeFileSync(`${RUNS}${name}`, Buffer.concat(chunks));
      res.writeHead(204);
      res.end();
    });
    return;
  }
  try {
    res.writeHead(200, { "content-type": "application/x-ndjson" });
    res.end(readFileSync(`${RUNS}${name}`));
  } catch {
    res.writeHead(404);
    res.end();
  }
}

createServer((req, res) => {
  if (req.url.startsWith("/runs")) return runs(req, res);
  if (req.url === "/__reload") {
    res.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-cache" });
    clients.add(res);
    req.on("close", () => clients.delete(res));
    return;
  }
  res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
  res.end(page);
}).listen(port, "127.0.0.1", () =>
  console.log(`process debugger UIs on http://localhost:${port}/?variant=A`),
);
