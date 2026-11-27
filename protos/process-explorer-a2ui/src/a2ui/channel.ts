// PROTOTYPE the transport between backend and view. In this page both run in one tab, but every
// message is serialised to JSON and delivered asynchronously, as a socket or a worker would: if
// something cannot cross a real wire, it cannot cross this one either.

import type { ClientAction, ServerMessage } from "./protocol";

export interface BackendChannel {
  send(msg: ServerMessage): void;
  onAction(fn: (a: ClientAction) => void): () => void;
}

export interface ViewChannel {
  onMessage(fn: (msg: ServerMessage) => void): () => void;
  sendAction(a: ClientAction): void;
}

function pipe<T>() {
  const listeners = new Set<(m: T) => void>();
  const queue: string[] = [];
  return {
    post(m: T) {
      queue.push(JSON.stringify(m));
      if (queue.length === 1)
        queueMicrotask(() => {
          for (const json of queue.splice(0)) for (const fn of listeners) fn(JSON.parse(json));
        });
    },
    on(fn: (m: T) => void) {
      listeners.add(fn);
      return () => {
        listeners.delete(fn);
      };
    },
  };
}

export function createLocalChannel(): { backend: BackendChannel; view: ViewChannel } {
  const down = pipe<ServerMessage>();
  const up = pipe<ClientAction>();
  return {
    backend: { send: down.post, onAction: up.on },
    view: { onMessage: down.on, sendAction: up.post },
  };
}
