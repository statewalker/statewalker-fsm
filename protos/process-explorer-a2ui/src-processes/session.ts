// PROTOTYPE one browser-server session of the product-report package: what the server (and the dev
// server, which re-imports this module after each rebuild) runs for every WebSocket.
import type { WebSocketLike } from "@statewalker/webrun-streams-ws";
import { serveExplorer } from "@/server/explorer-socket";
import { productReport } from "./product-report";

export const serveSession = (ws: WebSocketLike) => serveExplorer(ws, productReport);
