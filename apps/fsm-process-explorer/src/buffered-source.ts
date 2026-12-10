// A Worker's messages, kept from its start: the engine needs a moment (OPFS, the library) before
// it serves, and a page's request posted meanwhile must not be lost. Each listener added later
// first receives every message that came before it.
import type { MessageSource } from "@statewalker/fsm-process.core";

export function bufferedSource(source: MessageSource): MessageSource {
  const seen: MessageEvent[] = [];
  const listeners = new Set<(event: MessageEvent) => void>();
  source.addEventListener("message", (event) => {
    seen.push(event);
    for (const listener of listeners) listener(event);
  });
  return {
    addEventListener(_type, listener) {
      listeners.add(listener);
      for (const event of seen) listener(event);
    },
    removeEventListener(_type, listener) {
      listeners.delete(listener);
    },
  };
}
