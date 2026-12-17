// What the workerd scale tests measure beside the isolates' heap (sampleHeap): the workerd
// processes' resident memory, and a free port for the isolates' inspector.
import { readdirSync, readFileSync } from "node:fs";
import { createServer } from "node:net";

/** The workerd processes' resident memory (Linux `/proc`), in bytes. */
export function workerdRss(): number {
  let total = 0;
  for (const pid of readdirSync("/proc").filter((name) => /^\d+$/.test(name))) {
    try {
      if (!readFileSync(`/proc/${pid}/cmdline`, "utf8").includes("workerd")) continue;
      const rss = /VmRSS:\s+(\d+) kB/.exec(readFileSync(`/proc/${pid}/status`, "utf8"));
      if (rss) total += Number(rss[1]) * 1024;
    } catch {
      // Gone meanwhile.
    }
  }
  return total;
}

/** Samples `workerdRss` every `everyMs` until stopped: the peak above the level at its start. */
export function sampleRss(everyMs = 10) {
  const base = workerdRss();
  let peak = base;
  const timer = setInterval(() => {
    peak = Math.max(peak, workerdRss());
  }, everyMs);
  return {
    stop() {
      clearInterval(timer);
      peak = Math.max(peak, workerdRss());
      return { base, above: peak - base };
    },
  };
}

export const freePort = () =>
  new Promise<number>((resolve, reject) => {
    const server = createServer();
    server.once("error", reject);
    server.listen(0, () => {
      const { port } = server.address() as { port: number };
      server.close(() => resolve(port));
    });
  });
