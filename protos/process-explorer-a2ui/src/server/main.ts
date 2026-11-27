// PROTOTYPE browser-server, the server: `node dist/server.mjs` serves the client page on
// http://localhost:5391/ (PORT to change) and runs one explorer session per WebSocket on /a2ui.

import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import type { WebSocketLike } from "@statewalker/webrun-streams-ws";
import { WebSocketServer } from "ws";
import { serveExplorer } from "./explorer-socket";

const port = Number(process.env.PORT ?? 5391);
const page = readFileSync(new URL("./client.html", import.meta.url), "utf8");

const http = createServer((_req, res) => {
  res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
  res.end(page);
});
new WebSocketServer({ server: http, path: "/a2ui" }).on("connection", (ws) => serveExplorer(ws as unknown as WebSocketLike));
http.listen(port, () => console.log(`process explorer server on http://localhost:${port}/`));
