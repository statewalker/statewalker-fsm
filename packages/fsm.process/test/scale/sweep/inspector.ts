// The peak JavaScript heap of an isolate, sampled over its V8 inspector (statewalker-root#773):
// workerd has no memory API inside, but Miniflare opens its isolates' inspector
// (`inspectorPort`). An isolate answers only between tasks: the sampled code must let its event
// loop turn (yielding.ts).
import { WebSocket } from "ws";

type Target = { id: string; title?: string; webSocketDebuggerUrl: string };

/** The inspector's targets whose id matches `pattern` (workerd: `core:user:<worker name>`). */
async function targetsOf(port: number, pattern: RegExp): Promise<Target[]> {
  const response = await fetch(`http://127.0.0.1:${port}/json`);
  const targets = (await response.json()) as Target[];
  return targets.filter((t) => pattern.test(t.id));
}

export type HeapSampler = {
  /**
   * Stops sampling: the largest used heap answered (bytes), the largest used heap with its
   * ArrayBuffers' backing stores (where streamed bytes are, left out of the used heap; it counts
   * stores already freed but not yet released, so it is no proof of what is live), and how many
   * answers came.
   */
  stop(): Promise<{ peakBytes: number; peakWithBuffersBytes: number; samples: number }>;
};

/** Samples `Runtime.getHeapUsage` of the matching targets every `everyMs`, keeping the peak. */
export async function sampleHeap(
  port: number,
  pattern: RegExp,
  everyMs = 25,
): Promise<HeapSampler> {
  const targets = await targetsOf(port, pattern);
  if (!targets.length) throw new Error(`no inspector target matches ${pattern}`);
  const sockets = await Promise.all(
    targets.map(
      (t) =>
        new Promise<WebSocket>((resolve, reject) => {
          // A target's id may hold "#", which a URL reads as its fragment.
          const socket = new WebSocket(t.webSocketDebuggerUrl.replaceAll("#", "%23"));
          socket.once("open", () => resolve(socket));
          socket.once("error", reject);
        }),
    ),
  );
  let peakBytes = 0;
  let peakWithBuffersBytes = 0;
  let samples = 0;
  let id = 0;
  for (const socket of sockets) {
    socket.on("message", (data) => {
      const result = (
        JSON.parse(String(data)) as { result?: { usedSize?: number; backingStorageSize?: number } }
      ).result;
      const used = result?.usedSize;
      if (used === undefined) return;
      samples++;
      peakBytes = Math.max(peakBytes, used);
      peakWithBuffersBytes = Math.max(
        peakWithBuffersBytes,
        used + (result?.backingStorageSize ?? 0),
      );
    });
  }
  const ask = () => {
    for (const socket of sockets) {
      socket.send(JSON.stringify({ id: ++id, method: "Runtime.getHeapUsage" }));
    }
  };
  ask();
  const timer = setInterval(ask, everyMs);
  return {
    async stop() {
      clearInterval(timer);
      ask();
      // The last answers.
      await new Promise((resolve) => setTimeout(resolve, 4 * everyMs));
      for (const socket of sockets) socket.close();
      return { peakBytes, peakWithBuffersBytes, samples };
    },
  };
}
