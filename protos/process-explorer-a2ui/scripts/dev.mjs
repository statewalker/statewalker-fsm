// PROTOTYPE dev server, on http://localhost:5390/ (PORT to change). Rebuilds when a file under
// src/ changes and reloads open pages (a server-sent event after each rebuild); a failed rebuild
// keeps the last good version and prints the error.
//   pnpm dev          browser only: the page runs core and view, joined by a MessageChannel
//   pnpm dev:server   browser-server: the page is the view; the core runs here, one session per
//                     WebSocket on /a2ui (the session module is re-imported after each rebuild)
import { watch } from "node:fs";
import { createServer } from "node:http";
import { WebSocketServer } from "ws";
import { bundlePage, bundleServer, root } from "./bundle.mjs";

const serverMode = process.argv.includes("--server");
const port = Number(process.env.PORT ?? 5390);
const RELOAD = `<script>new EventSource("/__reload").onmessage = () => location.reload();</script>`;
const clients = new Set();
const sockets = new Set();
let page = "";
let serveSession;

async function rebuild() {
  const t = Date.now();
  try {
    const html = await bundlePage({
      input: serverMode ? "src/app/main-client.tsx" : "src-processes/main-browser.tsx",
      dev: true,
    });
    const end = html.lastIndexOf("</body>"); // the inlined code may contain "</body>" too
    page = `${html.slice(0, end)}${RELOAD}${html.slice(end)}`;
    if (serverMode) {
      const file = `${root}dist/dev/session.mjs`;
      await bundleServer("src-processes/session.ts", file);
      serveSession = (await import(`${file}?t=${Date.now()}`)).serveSession;
      for (const ws of sockets) ws.close(1012, "rebuilt"); // the pages reload into new sessions
    }
    console.log(`built in ${Date.now() - t} ms`);
    for (const res of clients) res.write("data: reload\n\n");
  } catch (error) {
    console.error(`build failed: ${error.message}`);
  }
}

let timer;
for (const dir of ["src", "src-processes"])
  watch(`${root}${dir}`, { recursive: true }, () => {
    clearTimeout(timer);
    timer = setTimeout(rebuild, 100);
  });

await rebuild();
const http = createServer((req, res) => {
  if (req.url === "/__reload") {
    res.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-cache" });
    clients.add(res);
    req.on("close", () => clients.delete(res));
    return;
  }
  res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
  res.end(page);
});
if (serverMode)
  new WebSocketServer({ server: http, path: "/a2ui" }).on("connection", (ws, req) => {
    sockets.add(ws);
    ws.on("close", () => sockets.delete(ws));
    serveSession(ws, req.url);
  });
http.listen(port, "127.0.0.1", () =>
  console.log(
    `process explorer (${serverMode ? "browser-server" : "browser only"}) on http://localhost:${port}/`,
  ),
);
