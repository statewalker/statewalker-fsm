// PROTOTYPE one browser-server session: what the server (and the dev server, which re-imports this
// module after each rebuild) runs for every WebSocket. The socket URL's query picks the package.
import type { WebSocketLike } from "@statewalker/webrun-streams-ws";
import { serveExplorer } from "@/server/explorer-socket";
import { packageFor } from "./packages";

export const serveSession = (ws: WebSocketLike, url = "") => serveExplorer(ws, packageFor(url.split("?")[1]));
