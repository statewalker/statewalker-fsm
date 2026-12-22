// Runs code in workerd through Miniflare, from Vitest in Node: the test worker
// (test/workerd/worker.ts) is bundled with esbuild and served by Miniflare with the Durable Object
// bindings of the durable-object entry. Tests call it over HTTP (`call`).
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { Miniflare } from "miniflare";
import { inject } from "vitest";
import { WebSocket } from "ws";
import { testAttempt } from "../../../../vitest.test-budget.attempt.ts";
import { nodeBundler, type Transport, webSocketTransport } from "../../src/node/index.ts";

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url));

/** The test worker as one ES module. */
export async function bundleWorker(entry = here("./worker.ts")): Promise<string> {
  const result = await build({
    entryPoints: [entry],
    bundle: true,
    write: false,
    format: "esm",
    platform: "neutral",
    target: "es2022",
    conditions: ["source", "worker", "browser"],
    mainFields: ["module", "main"],
    external: ["cloudflare:*"],
    logLevel: "silent",
  });
  return result.outputFiles[0].text;
}

export type Workerd = {
  readonly mf: Miniflare;
  /** POSTs `body` as JSON to `path` of the test worker and returns its JSON answer. */
  call<T = unknown>(path: string, body?: unknown): Promise<T>;
  /** The worker's URL (Miniflare's local server). */
  readonly url: URL;
  /**
   * Evicts a Durable Object of a binding, by name, as the runtime does with an idle object: its
   * hibernatable WebSockets stay open, and the next event creates the object again.
   */
  evict(binding: keyof typeof CLASSES, name: string): Promise<void>;
  /** The `SLOW` service a runner's job calls: each call waits until the test releases it. */
  readonly slow: { readonly calls: number; release(text: string): void };
  dispose(): Promise<void>;
};

const CLASSES = {
  HARNESS: "PortHarness",
  RUN: "FsmRun",
  DIRECTORY: "FsmDirectory",
  RUNNER: "FsmJobRunner",
  ENGINE: "FsmEngine",
} as const;

let bundled: Promise<string> | undefined;

const bundler = nodeBundler();
async function bundleService(request: { json(): Promise<unknown> }) {
  const { Response } = await import("miniflare");
  try {
    const code = await bundler((await request.json()) as Parameters<typeof bundler>[0]);
    return new Response(code);
  } catch (error) {
    const problems = (error as { problems?: unknown }).problems;
    return Response.json({ message: (error as Error).message, problems }, { status: 422 });
  }
}

/**
 * Starts the test worker in workerd. `persist` keeps the Durable Objects' storage in a folder, so
 * another workerd started on it later (a restart) finds it; `inject` has each run object write a
 * file into its run's data, before the object loads the run, when it holds run `inject.run`: a
 * change made while the run was down.
 */
export async function startWorkerd(
  options: {
    persist?: string;
    inject?: { run: string; path: string; content: string };
    /** A run whose stored Run control a debugger left paused, written before the run loads. */
    pause?: string;
    /** The bundles each engine object publishes at start (`LIBRARY`). */
    library?: unknown[];
    /** How much of a run one event of the run and engine objects carries (`SLICE`). */
    slice?: { commits: number; ms: number };
    /** How much of a shallow copy one alarm of a run object completes (`COPY_SLICE`, #492). */
    copySlice?: { bytes: number; commits: number; retryMs: number };
    /** The run objects' `logTimeout` (`LOG_TIMEOUT`): 0 commits at each step. */
    logTimeout?: number;
  } = {},
): Promise<Workerd> {
  // Bundled once for the run by global-setup.ts; bundled here when a run has no global setup.
  bundled ??= Promise.resolve(inject("workerdBundle") ?? bundleWorker());
  // The SLOW service: a long effect (an agent call) that answers once the test releases it.
  const waiting: Array<(text: string) => void> = [];
  let slowCalls = 0;
  const slowService = async () => {
    const { Response } = await import("miniflare");
    slowCalls++;
    const text = await new Promise<string>((resolve) => waiting.push(resolve));
    return new Response(text);
  };
  const mf = new Miniflare({
    ...(options.persist ? { durableObjectsPersist: options.persist } : {}),
    bindings: {
      ...(options.inject ? { INJECT_FILE: options.inject } : {}),
      ...(options.pause ? { PAUSE_RUN: options.pause } : {}),
      ...(options.slice ? { SLICE: options.slice as unknown as string } : {}),
      ...(options.copySlice ? { COPY_SLICE: options.copySlice as unknown as string } : {}),
      ...(options.logTimeout !== undefined ? { LOG_TIMEOUT: options.logTimeout } : {}),
      // Bundles are plain JSON; Miniflare types a JSON binding narrower than `unknown[]`.
      ...(options.library ? { LIBRARY: options.library as unknown as string } : {}),
    },
    name: "fsm-process",
    modules: [{ type: "ESModule", path: "worker.js", contents: await bundled }],
    compatibilityDate: "2025-09-01",
    durableObjects: {
      HARNESS: { className: "PortHarness", useSQLite: true },
      RUN: { className: "FsmRun", useSQLite: true },
      DIRECTORY: { className: "FsmDirectory", useSQLite: true },
      RUNNER: { className: "FsmJobRunner", useSQLite: true },
      ENGINE: { className: "FsmEngine", useSQLite: true },
    },
    workerLoaders: { LOADER: {} },
    // The archive's bucket: R2 kept by Miniflare (in memory), no cloud account.
    r2Buckets: ["ARCHIVE"],
    // esbuild cannot run in workerd: the worker's bundler calls the Node one.
    serviceBindings: { BUNDLER: bundleService, SLOW: slowService },
  });
  const url = await mf.ready;
  return {
    mf,
    url,
    slow: {
      get calls() {
        return slowCalls;
      },
      release(text) {
        waiting.shift()?.(text);
      },
    },
    evict: (binding, name) =>
      mf.unsafeEvictDurableObject("fsm-process", CLASSES[binding], {
        name,
        webSockets: "hibernate",
      }),
    async call<T>(path: string, body?: unknown) {
      const response = await mf.dispatchFetch(`http://workerd${path}`, {
        method: "POST",
        body: JSON.stringify(withAttempt(path, body ?? {})),
        headers: { "content-type": "application/json" },
      });
      const text = await response.text();
      if (!response.ok) throw new Error(`${path}: ${response.status} ${text}`);
      return (text ? JSON.parse(text) : undefined) as T;
    },
    dispose: () => mf.dispose(),
  };
}

/** The endpoints running a test in a Durable Object named after it (worker.ts). */
const PER_TEST = new Set(["/port", "/scenario"]);

/** A per-test call carries the test's attempt: a retry runs in an object of its own, on clean
 * storage (statewalker/statewalker-fsm#252). */
function withAttempt(path: string, body: unknown): unknown {
  return PER_TEST.has(path) ? { ...(body as object), attempt: testAttempt() } : body;
}

/** What the test worker answers for a test it ran: passed, or the error it threw. */
export type Outcome = { ok: true } | { ok: false; error: string };

export function expectPassed(outcome: Outcome): void {
  if (!outcome.ok) throw new Error(outcome.error);
}

/** A WebSocket to `path` of the test worker, as a text transport (the Node connector's). */
export async function webSocketTo(workerd: Workerd, path: string): Promise<Transport> {
  const url = new URL(path, workerd.url);
  url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
  const socket = new WebSocket(url);
  await new Promise<void>((resolve, reject) => {
    socket.once("open", () => resolve());
    socket.once("error", reject);
  });
  return webSocketTransport(socket);
}
