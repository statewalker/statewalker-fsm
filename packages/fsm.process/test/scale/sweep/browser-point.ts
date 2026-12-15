// One point of the browser sweep (statewalker-root#773): headless Chromium (Playwright) opens the
// sweep's page from a local server (OPFS needs a secure context: localhost is one), and the page
// runs the harness's scenario in a dedicated Worker on OPFS (browser-worker.ts). The browser
// measures neither CPU time nor a Worker's memory inside, so this host measures from outside:
//
// - CPU: the Worker thread's CPU time (/proc: the renderer's new `DedicatedWorker` thread), read
//   at the Worker's marks, which wait for it;
// - memory: the Worker isolate's peak used heap, over the DevTools protocol (non-flat sessions:
//   Playwright cannot address a page's flat child sessions);
// - wall: the scenario's own.
import { createServer, type Server } from "node:http";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { type Browser, type CDPSession, chromium, type Page } from "playwright";
import type { PointResult } from "../../../src/conformance/index.ts";
import type { ScaleShape } from "../../../src/core/index.ts";
import { nodeBundler } from "../../../src/node/index.ts";
import type { Mark } from "./browser-protocol.ts";
import { type Thread, threadCpuMs, threadsOf } from "./proc.ts";

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url));

async function bundle(entry: string): Promise<string> {
  const result = await build({
    entryPoints: [here(entry)],
    bundle: true,
    write: false,
    format: "esm",
    platform: "browser",
    target: "es2022",
    conditions: ["source", "worker", "browser"],
    logLevel: "silent",
  });
  return result.outputFiles[0].text;
}

/** The Worker threads of Chromium's renderers. */
const workerThreads = () => threadsOf("--type=renderer", /DedicatedWorker/);

/** Samples the used heap of every Worker the page starts, over its non-flat CDP session. */
async function heapOfWorkers(page: Page, everyMs = 25) {
  const cdp: CDPSession = await page.context().newCDPSession(page);
  const sessions = new Set<string>();
  let peakBytes = 0;
  let id = 0;
  cdp.on("Target.attachedToTarget", (event) => {
    if (event.targetInfo.type === "worker") sessions.add(event.sessionId);
  });
  cdp.on("Target.detachedFromTarget", (event) => {
    sessions.delete(event.sessionId);
  });
  cdp.on("Target.receivedMessageFromTarget", (event) => {
    const used = (JSON.parse(event.message) as { result?: { usedSize?: number } }).result?.usedSize;
    if (used !== undefined) peakBytes = Math.max(peakBytes, used);
  });
  await cdp.send("Target.setAutoAttach", {
    autoAttach: true,
    waitForDebuggerOnStart: false,
    flatten: false,
  });
  const timer = setInterval(() => {
    for (const sessionId of sessions) {
      const message = JSON.stringify({ id: ++id, method: "Runtime.getHeapUsage" });
      // A Worker that just ended has no session any more.
      cdp.send("Target.sendMessageToTarget", { sessionId, message }).catch(() => {});
    }
  }, everyMs);
  return {
    /** The peak since the last reset. */
    take() {
      const peak = peakBytes;
      peakBytes = 0;
      return peak;
    },
    stop: () => clearInterval(timer),
  };
}

export type ScaleBrowser = {
  /** Runs `shape` in a new Worker on a fresh OPFS folder; fails past `timeoutMs`. */
  run(shape: Partial<ScaleShape>, timeoutMs: number): Promise<PointResult>;
  dispose(): Promise<void>;
};

/** Starts Chromium on the sweep's page. */
export async function startScaleBrowser(): Promise<ScaleBrowser> {
  const [page, worker] = await Promise.all([
    bundle("browser-page.ts"),
    bundle("browser-worker.ts"),
  ]);
  const files: Record<string, [string, string]> = {
    "/": ["text/html", '<!doctype html><script type="module" src="/page.js"></script>'],
    "/page.js": ["text/javascript", page],
    "/worker.js": ["text/javascript", worker],
  };
  const server: Server = createServer((request, response) => {
    const file = files[request.url ?? ""];
    if (!file) return void response.writeHead(404).end();
    response.writeHead(200, { "content-type": file[0] }).end(file[1]);
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address() as { port: number };
  let browser: Browser | undefined;
  try {
    browser = await chromium.launch();
    const tab = await browser.newPage();
    let crashed: (() => void) | undefined;
    tab.on("crash", () => crashed?.());
    const bundler = nodeBundler();
    await tab.exposeFunction("sweepBundle", (input: Parameters<typeof bundler>[0]) =>
      bundler(input),
    );
    // The Worker's thread is the one that was not there before the point.
    let before = new Set<number>();
    let thread: Thread | undefined;
    const cpu: Partial<Record<Mark, number>> = {};
    await tab.exposeFunction("sweepMark", (name: Mark) => {
      if (name === "begin") {
        const started = workerThreads().filter((t) => !before.has(t.tid));
        thread = started.length === 1 ? started[0] : undefined;
      }
      if (thread) cpu[name] = threadCpuMs(thread);
    });
    await tab.goto(`http://localhost:${port}/`);
    const heap = await heapOfWorkers(tab);
    let points = 0;
    return {
      async run(shape, timeoutMs) {
        before = new Set(workerThreads().map((t) => t.tid));
        thread = undefined;
        delete cpu.begin;
        delete cpu.end;
        heap.take();
        let timer: ReturnType<typeof setTimeout> | undefined;
        const failed = new Promise<PointResult>((resolve) => {
          timer = setTimeout(
            () => resolve({ failure: { kind: "timeout", message: `after ${timeoutMs / 1000} s` } }),
            timeoutMs,
          );
          crashed = () =>
            resolve({
              failure: { kind: "crash", message: "the renderer crashed (out of memory?)" },
            });
        });
        const ran = tab
          .evaluate(([s, dir]) => window.runPoint(s, dir), [shape, `sweep-${++points}`] as const)
          .catch(
            (error: Error): PointResult => ({
              failure: { kind: "crash", message: error.message.slice(0, 300) },
            }),
          );
        const result = await Promise.race([ran, failed]);
        clearTimeout(timer);
        const peakBytes = heap.take();
        if (!("measures" in result)) return result;
        const cpuMs =
          cpu.begin !== undefined && cpu.end !== undefined ? cpu.end - cpu.begin : undefined;
        const { cpuMs: _, ...measures } = result.measures;
        return {
          measures: { ...measures, ...(cpuMs !== undefined ? { cpuMs } : {}), peakBytes },
        };
      },
      async dispose() {
        heap.stop();
        await browser?.close();
        server.close();
      },
    };
  } catch (error) {
    await browser?.close();
    server.close();
    throw error;
  }
}
