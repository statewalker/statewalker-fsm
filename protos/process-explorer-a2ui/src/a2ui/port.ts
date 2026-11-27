// PROTOTYPE the transport of A2UI: a MessagePort. In one page it is a port of a standard
// MessageChannel (messages cross by structured clone); between a server and a browser it is a
// WebSocket made to look like a port (`jsonPort` over @statewalker/webrun-streams-ws's byte target,
// one JSON message per WebSocket message). Backend and view only ever see a `MessagePortLike`.

export type PortListener = (event: { data: unknown }) => void;

/** The part of a MessagePort the channel uses. A DOM / Node `MessagePort` satisfies it as is. */
export interface MessagePortLike {
  postMessage(message: unknown): void;
  addEventListener(type: "message", listener: PortListener): void;
  removeEventListener(type: "message", listener: PortListener): void;
  /** A MessagePort delivers nothing until started (implicit only with `onmessage`). */
  start?(): void;
  close?(): void;
}

/** A pipe of byte messages: webrun's `MessageTarget`, e.g. `messageTargetOverWebSocket(ws).target`. */
export interface ByteTarget {
  postMessage(message: Uint8Array): void;
  addEventListener(type: "message", listener: (event: MessageEvent) => void): void;
  removeEventListener(type: "message", listener: (event: MessageEvent) => void): void;
  close?(): Promise<void> | void;
}

/**
 * A byte pipe as a port of JSON values: UTF-8 JSON, one value per byte message. Like a MessagePort,
 * it subscribes at once and queues what arrives until `start()`, so messages sent the moment the
 * pipe opened are not lost while the receiver is still being set up.
 */
export function jsonPort(target: ByteTarget): MessagePortLike {
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  const listeners = new Set<PortListener>();
  let queue: unknown[] | undefined = [];
  const deliver = (data: unknown) => {
    for (const fn of [...listeners]) fn({ data });
  };
  target.addEventListener("message", (event) => {
    const data = JSON.parse(decoder.decode(event.data as Uint8Array));
    if (queue) queue.push(data);
    else deliver(data);
  });
  return {
    postMessage: (message) => target.postMessage(encoder.encode(JSON.stringify(message))),
    addEventListener: (_type, listener) => void listeners.add(listener),
    removeEventListener: (_type, listener) => void listeners.delete(listener),
    start() {
      const pending = queue ?? [];
      queue = undefined;
      for (const data of pending) deliver(data);
    },
    close: () => void target.close?.(),
  };
}
