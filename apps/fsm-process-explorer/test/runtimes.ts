// The runtimes an app's end-to-end tests run its engine on (statewalker/statewalker-root#768),
// one suite per runtime over the same built app:
//
//   browser   the page's own Worker (OPFS, Web Locks): a static server, nothing else
//   node      a Node host (`createNodeHost`) behind the Node engine server (`serveEngine`), which
//             serves the app, the engine file and the engine's WebSocket; a fresh home per test
//   workerd-runs
//             the apps' default workerd host, of one object per run (workerd/runs-host.ts), in
//             Miniflare: the app from its assets, the engine file, the run directory serving the
//             explorer and the engine API spanning the run objects, each run's object its views
//             and debugger (statewalker/statewalker-root#770, statewalker/statewalker-fsm#392);
//             fresh storage per test
//   workerd   the apps' second workerd host, of one engine object (workerd/host.ts), in
//             Miniflare: one Durable Object hosting the whole engine (`EngineObject`); fresh
//             storage per test
//   cellb     the engine object's host (workerd/host.ts) on CellB (test/cellb.ts), in a Node process of its own, started ahead
//             of the test; only where CellB is (`FSM_CELLB`, or the package installed):
//             cellb.dev's CI runs it
//   cellb-browser
//             the same host on CellB in a tab of the test's browser context (test/cellb-browser.ts):
//             the engine object in a cell on OPFS, reached through CellB's ServiceWorker; only
//             where CellB is, as cellb
//
// `FSM_RUNTIMES` (comma-separated) picks some; all there are by default. The debugger's tests use
// this too.

import { mkdtemp, readFile, rm, stat } from "node:fs/promises";
import type { Server } from "node:http";
import { tmpdir } from "node:os";
import { extname, join, resolve, sep } from "node:path";
import { createAgents, scriptedAdapter, singleUserPolicy } from "@statewalker/fsm.process";
import { createNodeHost, serveEngine } from "@statewalker/fsm.process/node";
import { Miniflare, Response as MiniflareResponse } from "miniflare";
import type { Browser, BrowserContext } from "playwright";
import { inject } from "vitest";
import { WebSocketServer } from "ws";
// @ts-expect-error: a plain ES module without declarations
import { serve } from "../build.mjs";
import { decodeLibrary, LIBRARY_FILE } from "../src/library-file.ts";
import {
  buildCellbProject,
  cachedCellbProject,
  cellbEntry,
  prepareServedCellb,
  servedCellb,
} from "./cellb.ts";
import { buildTab, hostedSite, prepareHostedSite } from "./cellb-browser.ts";
import { bundleHost, ENGINE_HOST, RUNS_HOST } from "./host-bundle.ts";
import type { RuntimeName } from "./runtime-names.ts";

export {
  RUNTIMES,
  type RuntimeName,
  scaleRuntimeOf,
  selectRuntimes,
} from "./runtime-names.ts";

/** An engine on a runtime, serving the built app at `url`. */
export type Runtime = {
  readonly name: RuntimeName;
  readonly url: string;
  /** Stops the engine and starts it again on the same state, at the same address. */
  restart(): Promise<void>;
  /**
   * Posts `body` to `path` of the host from where it is reached (cellb-browser: from its tab, since
   * its project answers no request from outside the browser); the others are reached at `url`.
   */
  post?(path: string, body: string): Promise<{ status: number; text: string }>;
  /** The test's browser context, when the test gave its browser (`RuntimeOptions.browser`). */
  readonly context?: BrowserContext;
  close(): Promise<void>;
};

/** A runtime with the test's browser context. */
export type RuntimeInContext = Runtime & { readonly context: BrowserContext };

/** What a test may give a runtime before its engine starts (the scale tests' seeds). */
export type RuntimeOptions = {
  /**
   * The browser the test opens the app in: the runtime then makes the test's browser context
   * (`context`), and closes it with the engine. cellb-browser runs its engine in a tab of that
   * context, and needs it.
   */
  browser?: Browser;
  /** Node: fills the host's home (its run store) before the host first starts. */
  home?(home: string): Promise<void>;
  /**
   * workerd, workerd-runs and the CellB runtimes: the host Worker's entry, in place of the
   * runtime's own (workerd/host.ts exporting `FsmEngine`, or workerd/runs-host.ts exporting
   * `FsmDirectory` and `FsmRun`).
   */
  workerdHost?: string;
  /** workerd: opens the isolates' V8 inspector on this port (a scale test samples the heap). */
  inspectorPort?: number;
  /**
   * workerd: binds the host's `ARCHIVE` R2 bucket (Miniflare's local R2, kept with the objects'
   * storage), so the run objects archive there instead of in their own storage (#451).
   */
  archiveBucket?: boolean;
  /**
   * The CellB runtimes: whether to start a spare process or host tab for the next start over the
   * same app (default: yes). A seeded app's runtime starts once: a spare would only take CPU from
   * the suite's setup (statewalker/cellb.dev#491).
   */
  spare?: boolean;
};

/** The one person of a local engine, as the apps' Workers have it. */
const me = { kind: "person" as const, id: "me" };

/** The browser runtime: one static server for every test (each test has its own browser context). */
async function browserRuntime(app: string): Promise<Runtime> {
  const { server, url } = (await serve(app)) as { server: Server; url: string };
  return {
    name: "browser",
    url,
    async restart() {},
    async close() {
      server.close();
    },
  };
}

/** The Node runtime: a host in its own home, the library of the app's build published. */
async function nodeRuntime(app: string, options: RuntimeOptions = {}): Promise<Runtime> {
  const home = await mkdtemp(join(tmpdir(), "fsm-app-node-"));
  await options.home?.(home);
  const bundles = decodeLibrary(await readFile(join(app, LIBRARY_FILE), "utf8"));
  let stop: (() => Promise<void>) | undefined;
  let port = 0;
  let url = "";
  const start = async (resumeRuns: boolean) => {
    const started = await createNodeHost({
      home,
      actor: me,
      policy: singleUserPolicy(me),
      resumeRuns,
      // Agent states play the processes' scripted stand-ins, as in the browser's Worker; an
      // alternative's replay the original's calls (Restart from here).
      agents: (loader, { recorded }) =>
        createAgents({
          adapters: { scripted: scriptedAdapter({ loader }), recorded },
          default: "scripted",
        }),
    });
    await started.publish(bundles);
    const webSockets = new WebSocketServer({ noServer: true });
    const server = await serveEngine({
      host: started,
      app,
      port,
      webSockets,
      debugger: { maxTracks: 20 },
    });
    url = server.url.replace("127.0.0.1", "localhost");
    port = Number(new URL(server.url).port);
    stop = async () => {
      for (const client of webSockets.clients) client.terminate();
      await server.close();
      await started.close();
    };
  };
  await start(false);
  return {
    name: "node",
    get url() {
      return url;
    },
    async restart() {
      await stop?.();
      await start(true);
    },
    async close() {
      await stop?.();
      await rm(home, { recursive: true, force: true, maxRetries: 5 });
    },
  };
}

const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".map": "application/json",
};

/** The app's files as the host Worker's ASSETS binding (Workers static assets, in Node). */
function assetsOf(app: string) {
  const root = resolve(app);
  return async (request: { url: string }) => {
    const path = decodeURIComponent(new URL(request.url).pathname);
    const file = resolve(root, `.${path === "/" ? "/index.html" : path}`);
    if (!file.startsWith(`${root}${sep}`)) return new MiniflareResponse("", { status: 404 });
    try {
      if (!(await stat(file)).isFile()) throw new Error("not a file");
      return new MiniflareResponse(await readFile(file), {
        headers: { "content-type": TYPES[extname(file)] ?? "application/octet-stream" },
      });
    } catch {
      return new MiniflareResponse("", { status: 404 });
    }
  };
}

/** The run's cache of CellB builds (cellb-prebuild.ts), where the run's global setup made one. */
const cellbCache = (): string | undefined => inject("cellbCache");

/** The apps' host `entry` bundled: once for the run where there is a cache of it. */
const hostScript = (entry: string) => bundleHost(entry, cellbCache());

/** The host's project over `app` built by CellB: in the run's cache when there is one. */
function cellbProjectOf(entry: string, app: string, script: string): Promise<string> {
  const cache = cellbCache();
  return cache
    ? cachedCellbProject(cache, entry, app, script)
    : buildCellbProject(entry, app, script);
}

/** The Durable Objects of each workerd host: the run objects (the default), or one engine object. */
const DURABLE_OBJECTS = {
  "workerd-runs": {
    DIRECTORY: { className: "FsmDirectory", useSQLite: true },
    RUN: { className: "FsmRun", useSQLite: true },
  },
  workerd: { ENGINE: { className: "FsmEngine", useSQLite: true } },
};

/** The host each workerd runtime runs: run objects (the apps' default), or the engine object. */
const WORKERD_HOSTS = { "workerd-runs": RUNS_HOST, workerd: ENGINE_HOST };

/** The workerd runtime: the host Worker in Miniflare, its Durable Objects in their own folder. */
async function workerdRuntime(
  app: string,
  options: RuntimeOptions = {},
  name: "workerd-runs" | "workerd" = "workerd-runs",
): Promise<Runtime> {
  const persist = await mkdtemp(join(tmpdir(), "fsm-app-workerd-"));
  const script = await hostScript(options.workerdHost ?? WORKERD_HOSTS[name]);
  let mf: Miniflare | undefined;
  let port = 0;
  let url = "";
  const start = async () => {
    const started = new Miniflare({
      name: "fsm-process-apps",
      modules: [{ type: "ESModule", path: "host.js", contents: script }],
      compatibilityDate: "2025-09-01",
      durableObjects: DURABLE_OBJECTS[name],
      durableObjectsPersist: persist,
      workerLoaders: { LOADER: {} },
      serviceBindings: { ASSETS: assetsOf(app) },
      ...(options.inspectorPort ? { inspectorPort: options.inspectorPort } : {}),
      ...(options.archiveBucket ? { r2Buckets: ["ARCHIVE"], r2Persist: join(persist, "r2") } : {}),
      port,
    });
    const ready = await started.ready;
    mf = started;
    port = Number(ready.port);
    url = `http://localhost:${port}/`;
  };
  await start();
  return {
    name,
    get url() {
      return url;
    },
    async restart() {
      await mf?.dispose();
      await start();
    },
    async close() {
      await mf?.dispose();
      await rm(persist, { recursive: true, force: true, maxRetries: 5 });
    },
  };
}

/**
 * CellB's entry and the built project of the engine object's host (CellB's shape), or of
 * `options.workerdHost`, over `app`.
 */
async function cellbBuilt(app: string, options: RuntimeOptions) {
  const entry = cellbEntry();
  if (!entry) throw new Error("cellb: CellB is not there (FSM_CELLB)");
  const project = await cellbProjectOf(
    entry,
    app,
    await hostScript(options.workerdHost ?? ENGINE_HOST),
  );
  return { entry, project };
}

/**
 * The cellb runtime: the host Worker on CellB in its own process (the spare one started for it),
 * its cells in their own folder.
 */
async function cellbRuntime(app: string, options: RuntimeOptions = {}): Promise<Runtime> {
  const { entry, project } = await cellbBuilt(app, options);
  const cellb = await servedCellb(entry, project, { spare: options.spare });
  return {
    name: "cellb",
    url: `http://localhost:${cellb.port}/`,
    restart: () => cellb.restart(),
    close: () => cellb.close(),
  };
}

/** cellb-browser's site over `app` (its tab's files and the built host), and the test's browser. */
async function cellbBrowserSite(app: string, options: RuntimeOptions) {
  const entry = cellbEntry();
  if (!entry) throw new Error("cellb-browser: CellB is not there (FSM_CELLB)");
  const { browser } = options;
  if (!browser) throw new Error("cellb-browser: the runtime runs in the test's browser");
  const [project, tab] = await Promise.all([
    cellbProjectOf(entry, app, await hostScript(options.workerdHost ?? ENGINE_HOST)),
    buildTab(entry, cellbCache()),
  ]);
  return { browser, site: { tab, project } };
}

/**
 * Prepares `name`'s first start over `app` in a suite's setup, so that its first test does not
 * pay for it: cellb builds its project and starts a spare process, cellb-browser builds its site
 * and starts a spare host tab; the others need nothing.
 */
export async function prepareRuntime(
  name: RuntimeName,
  app: string,
  options: RuntimeOptions & { browser: Browser },
): Promise<void> {
  if (name === "cellb") {
    const { entry, project } = await cellbBuilt(app, options);
    await prepareServedCellb(entry, project);
    return;
  }
  if (name !== "cellb-browser") return;
  const { browser, site } = await cellbBrowserSite(app, options);
  await prepareHostedSite(browser, site);
}

/**
 * The cellb-browser runtime: the host Worker on CellB in a tab of the test's browser context,
 * served with its built project from a static server of its own.
 */
async function cellbBrowserRuntime(app: string, options: RuntimeOptions = {}): Promise<Runtime> {
  const { browser, site } = await cellbBrowserSite(app, options);
  const hosted = await hostedSite(browser, site, { spare: options.spare });
  return {
    name: "cellb-browser",
    url: hosted.url,
    context: hosted.context,
    restart: () => hosted.host.restart(),
    post: (path, body) => hosted.host.post(path, body),
    close: () => hosted.close(),
  };
}

/** `runtime` with a new context of `browser`, closed with it. */
async function inNewContext(runtime: Runtime, browser: Browser): Promise<RuntimeInContext> {
  const context = await browser.newContext();
  return {
    name: runtime.name,
    get url() {
      return runtime.url;
    },
    restart: () => runtime.restart(),
    ...(runtime.post ? { post: runtime.post.bind(runtime) } : {}),
    context,
    async close() {
      await context.close().catch(() => {});
      await runtime.close();
    },
  };
}

/**
 * Starts `name`'s engine over the built app in `app`; with `options.browser`, with the test's
 * browser context too.
 */
export function startRuntime(
  name: RuntimeName,
  app: string,
  options: RuntimeOptions & { browser: Browser },
): Promise<RuntimeInContext>;
export function startRuntime(
  name: RuntimeName,
  app: string,
  options?: RuntimeOptions,
): Promise<Runtime>;
export async function startRuntime(
  name: RuntimeName,
  app: string,
  options: RuntimeOptions = {},
): Promise<Runtime> {
  if (name === "cellb-browser") return cellbBrowserRuntime(app, options);
  const runtime = await startEngine(name, app, options);
  return options.browser ? inNewContext(runtime, options.browser) : runtime;
}

/** Starts `name`'s engine over the built app in `app` (any runtime but cellb-browser). */
function startEngine(name: RuntimeName, app: string, options: RuntimeOptions): Promise<Runtime> {
  if (name === "node") return nodeRuntime(app, options);
  if (name === "workerd-runs" || name === "workerd") return workerdRuntime(app, options, name);
  if (name === "cellb") return cellbRuntime(app, options);
  return browserRuntime(app);
}
