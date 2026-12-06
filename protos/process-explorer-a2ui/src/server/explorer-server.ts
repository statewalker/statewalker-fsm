// PROTOTYPE browser-server, the server: serves the client page and hands every WebSocket on /a2ui
// to `session` with the socket's URL (its query names the process package: src-processes/session.ts).

import { createServer } from "node:http";
import type { WebSocketLike } from "@statewalker/webrun-streams-ws";
import { WebSocketServer } from "ws";

export function startExplorerServer({
  page,
  session,
  port,
}: {
  page: string;
  session: (ws: WebSocketLike, url?: string) => void;
  port: number;
}) {
  const http = createServer((_req, res) => {
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    res.end(page);
  });
  new WebSocketServer({ server: http, path: "/a2ui" }).on("connection", (ws, req) =>
    session(ws as unknown as WebSocketLike, req.url),
  );
  http.listen(port, () => console.log(`process explorer server on http://localhost:${port}/`));
  return http;
}
