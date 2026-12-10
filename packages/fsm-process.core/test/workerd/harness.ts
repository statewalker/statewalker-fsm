// Runs code in workerd through Miniflare, from Vitest in Node: the test worker
// (test/workerd/worker.ts) is bundled with esbuild and served by Miniflare with the Durable Object
// bindings of the durable-object entry. Tests call it over HTTP (`call`).
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { Miniflare } from "miniflare";

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url));
const sharedViews = here("../../node_modules/@statewalker/shared-views/src/index.ts");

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
    alias: { "@statewalker/shared-views": sharedViews },
    external: ["cloudflare:*"],
    logLevel: "silent",
  });
  return result.outputFiles[0].text;
}

export type Workerd = {
  readonly mf: Miniflare;
  /** POSTs `body` as JSON to `path` of the test worker and returns its JSON answer. */
  call<T = unknown>(path: string, body?: unknown): Promise<T>;
  dispose(): Promise<void>;
};

let bundled: Promise<string> | undefined;

/** Starts the test worker in workerd. */
export async function startWorkerd(): Promise<Workerd> {
  bundled ??= bundleWorker();
  const mf = new Miniflare({
    name: "fsm-process",
    modules: [{ type: "ESModule", path: "worker.js", contents: await bundled }],
    compatibilityDate: "2025-09-01",
    durableObjects: {
      HARNESS: { className: "PortHarness", useSQLite: true },
    },
    workerLoaders: { LOADER: {} },
  });
  await mf.ready;
  return {
    mf,
    async call<T>(path: string, body?: unknown) {
      const response = await mf.dispatchFetch(`http://workerd${path}`, {
        method: "POST",
        body: JSON.stringify(body ?? {}),
        headers: { "content-type": "application/json" },
      });
      const text = await response.text();
      if (!response.ok) throw new Error(`${path}: ${response.status} ${text}`);
      return JSON.parse(text) as T;
    },
    dispose: () => mf.dispose(),
  };
}

/** What the test worker answers for a test it ran: passed, or the error it threw. */
export type Outcome = { ok: true } | { ok: false; error: string };

export function expectPassed(outcome: Outcome): void {
  if (!outcome.ok) throw new Error(outcome.error);
}
