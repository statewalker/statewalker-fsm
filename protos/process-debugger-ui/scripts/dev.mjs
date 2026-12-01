// PROTOTYPE dev server on http://localhost:5391/ (PORT to change). Rebuilds when a file under src/
// changes and reloads open pages; a failed rebuild keeps the last good page and prints the error.
import { watch } from "node:fs";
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
createServer((req, res) => {
  if (req.url === "/__reload") {
    res.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-cache" });
    clients.add(res);
    req.on("close", () => clients.delete(res));
    return;
  }
  res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
  res.end(page);
}).listen(port, "127.0.0.1", () => console.log(`process debugger UIs on http://localhost:${port}/?variant=A`));
