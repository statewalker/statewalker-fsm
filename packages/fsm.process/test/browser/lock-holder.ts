// A Worker that takes a run's Web Lock and holds it until it is terminated.
import { webLocksRunLock } from "../../src/adapters/browser/index.ts";

self.onmessage = async (event: MessageEvent<{ run: string; prefix: string }>) => {
  const lease = await webLocksRunLock({ prefix: event.data.prefix }).acquire(event.data.run);
  self.postMessage({ held: !!lease?.held });
};
