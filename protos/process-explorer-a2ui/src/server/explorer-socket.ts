// PROTOTYPE browser-server, server side: one explorer session per WebSocket. The socket becomes a
// MessagePort (src/a2ui/ws-port.ts) and an ExplorerBackend runs the given package on it, with its
// own engine and world. The session ends when the socket closes.

import type { WebSocketLike } from "@statewalker/webrun-streams-ws";
import { backendChannel } from "../a2ui/channel";
import { webSocketPort } from "../a2ui/ws-port";
import { ExplorerBackend } from "../core/debugger/explorer-backend";
import type { ProcessPackage } from "../core/engine/types";

export function serveExplorer(ws: WebSocketLike, pkg: ProcessPackage) {
  const { port, signal } = webSocketPort(ws);
  const backend = new ExplorerBackend(pkg, backendChannel(port));
  signal.addEventListener("abort", () => backend.dispose(), { once: true });
  return backend;
}
