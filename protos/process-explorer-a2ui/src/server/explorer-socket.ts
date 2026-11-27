// PROTOTYPE browser-server, server side: one explorer session per WebSocket. The socket becomes a
// MessagePort (src/a2ui/ws-port.ts) and an ExplorerBackend runs on it, with its own engine and world. The session ends when the socket closes.

import type { WebSocketLike } from "@statewalker/webrun-streams-ws";
import { backendChannel } from "../a2ui/channel";
import { webSocketPort } from "../a2ui/ws-port";
import { ExplorerBackend } from "../core/debugger/explorer-backend";
import { productReport } from "../processes/product-report";

export function serveExplorer(ws: WebSocketLike) {
  const { port, signal } = webSocketPort(ws);
  const backend = new ExplorerBackend(productReport, backendChannel(port));
  signal.addEventListener("abort", () => backend.dispose(), { once: true });
  return backend;
}
