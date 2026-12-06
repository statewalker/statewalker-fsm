// PROTOTYPE browser-server, the server: `node dist/server.mjs` serves dist/client.html on
// http://localhost:5391/ (PORT to change) and runs one session per WebSocket on /a2ui (`?process=` picks the package).
import { readFileSync } from "node:fs";
import { startExplorerServer } from "@/server/explorer-server";
import { serveSession } from "./session";

startExplorerServer({
  page: readFileSync(new URL("./client.html", import.meta.url), "utf8"),
  session: serveSession,
  port: Number(process.env.PORT ?? 5391),
});
