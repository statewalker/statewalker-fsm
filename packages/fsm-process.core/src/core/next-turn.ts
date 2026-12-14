// The next turn of the event loop (statewalker-fsm#272), on every runtime the engine runs on:
// after the promise jobs queued now, and after the I/O callbacks due now. The one place that
// chooses how: `setImmediate` where there is one (Node), a `MessageChannel` message (browsers,
// workerd), a zero-delay timer otherwise.

/** Resolves on the next turn of the event loop. */
export function nextTurn(): Promise<void> {
  const g = globalThis as { setImmediate?: (callback: () => void) => unknown };
  if (typeof g.setImmediate === "function") {
    const immediate = g.setImmediate;
    return new Promise((resolve) => {
      immediate(() => resolve());
    });
  }
  if (typeof MessageChannel === "function") {
    const { port1, port2 } = new MessageChannel();
    return new Promise((resolve) => {
      port1.onmessage = () => {
        port1.close();
        resolve();
      };
      port2.postMessage(null);
    });
  }
  return new Promise((resolve) => setTimeout(resolve, 0));
}
