// PROTOTYPE one browser-server session: what the server (and the dev server, which re-imports this
// module after each rebuild) runs for every WebSocket. The socket URL's query picks the package
// loaded first; the toolbar switches within the catalog.
import type { WebSocketLike } from "@statewalker/webrun-streams-ws";
import { serveExplorer } from "@/server/explorer-socket";
import { PACKAGES } from "./packages";

export const serveSession = (ws: WebSocketLike, url = "") =>
  serveExplorer(ws, PACKAGES, new URLSearchParams(url.split("?")[1]).get("process") ?? undefined);
