// PROTOTYPE the two ends of an A2UI connection over one MessagePort. The backend sends server
// messages and receives actions; the view does the reverse. The shapes never overlap
// (`createSurface`/`updateComponents`/… vs `action`), so no envelope is needed.

import type { MessagePortLike, PortListener } from "./port";
import type { ClientAction, ServerMessage } from "./protocol";

export interface BackendChannel {
  send(msg: ServerMessage): void;
  onAction(fn: (a: ClientAction) => void): () => void;
}

export interface ViewChannel {
  onMessage(fn: (msg: ServerMessage) => void): () => void;
  sendAction(a: ClientAction): void;
}

function listen<T>(
  port: MessagePortLike,
  accept: (data: unknown) => data is T,
  fn: (m: T) => void,
) {
  const listener: PortListener = (event) => {
    if (accept(event.data)) fn(event.data);
  };
  port.addEventListener("message", listener);
  port.start?.();
  return () => port.removeEventListener("message", listener);
}

const isAction = (d: unknown): d is ClientAction =>
  typeof d === "object" && d !== null && "action" in d;
const isServerMessage = (d: unknown): d is ServerMessage =>
  typeof d === "object" && d !== null && !("action" in d);

export function backendChannel(port: MessagePortLike): BackendChannel {
  return {
    send: (msg) => port.postMessage(msg),
    onAction: (fn) => listen(port, isAction, fn),
  };
}

export function viewChannel(port: MessagePortLike): ViewChannel {
  return {
    onMessage: (fn) => listen(port, isServerMessage, fn),
    sendAction: (a) => port.postMessage(a),
  };
}
