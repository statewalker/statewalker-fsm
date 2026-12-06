// PROTOTYPE a WebSocket as an A2UI MessagePort, the same on both ends: @statewalker/webrun-streams-ws
// turns the open socket into a byte target (and a signal that aborts when it closes), jsonPort
// makes that a port of JSON messages. Server: call `webSocketPort` on each accepted socket.
// Browser (or Node client): `openWebSocketPort(url)`.

import { messageTargetOverWebSocket, type WebSocketLike } from "@statewalker/webrun-streams-ws";
import { jsonPort, type MessagePortLike } from "./port";

export interface WebSocketPort {
  port: MessagePortLike;
  /** Aborts when the socket closes. */
  signal: AbortSignal;
}

/** An OPEN socket as a port. Call it synchronously on open/connection: nothing it receives is lost. */
export function webSocketPort(ws: WebSocketLike): WebSocketPort {
  const { target, signal } = messageTargetOverWebSocket(ws);
  return { port: jsonPort(target), signal };
}

/**
 * Open a socket and make it a port inside the `open` handler itself: a server may send at once,
 * and a frame can arrive with the open event, before a promise continuation would run.
 */
export function openWebSocketPort(
  url: string,
  WebSocketCtor: new (url: string) => WebSocketLike = globalThis.WebSocket as never,
): Promise<WebSocketPort> {
  return new Promise((resolve, reject) => {
    const ws = new WebSocketCtor(url);
    const onError = () => reject(new Error(`cannot open ${url}`));
    ws.addEventListener("error", onError);
    ws.addEventListener("open", () => {
      ws.removeEventListener("error", onError);
      resolve(webSocketPort(ws));
    });
  });
}
