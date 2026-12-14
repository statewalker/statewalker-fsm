// The runtimes an app's end-to-end tests run its engine on (statewalker/statewalker-root#768),
// one suite per runtime over the same built app:
//
//   browser   the page's own Worker (OPFS, Web Locks): a static server, nothing else
//   node      a Node host (`createNodeHost`) behind the Node engine server (`serveEngine`), which
//             serves the app, the engine file and the engine's WebSocket; a fresh home per test
//   workerd   the apps' workerd host (workerd/host.ts) in Miniflare: the app from its assets, the
//             engine file, and the engine object (one Durable Object hosting the whole engine);
//             fresh storage per test
//   cellb     the same host on CellB (test/cellb.ts), in a Node process of its own, started ahead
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
import { fileURLToPath } from "node:url";
import { createAgents, scriptedAdapter, singleUserPolicy } from "@statewalker/fsm-process.core";
import { createNodeHost, serveEngine } from "@statewalker/fsm-process.core/node";
import { build as esbuild } from "esbuild";
import { Miniflare, Response as MiniflareResponse } from "miniflare";
import type { Browser, BrowserContext } from "playwright";
import { WebSocketServer } from "ws";
// @ts-expect-error: a plain ES module without declarations
import { serve } from "../build.mjs";
import { decodeLibrary, LIBRARY_FILE } from "../src/library-file.ts";
import { buildCellbProject, cellbEntry, prepareServedCellb, servedCellb } from "./cellb.ts";
import { buildTab, hostedSite, prepareHostedSite } from "./cellb-browser.ts";

export type RuntimeName = "browser" | "node" | "workerd" | "cellb" | "cellb-browser";

const ALL: RuntimeName[] = ["browser", "node", "workerd", "cellb", "cellb-browser"];

/** The runtimes that run on CellB: there only where CellB is. */
const ON_CELLB: RuntimeName[] = ["cellb", "cellb-browser"];

/**
 * The runtimes named in `spec` (`FSM_RUNTIMES`: comma-separated, unknown names left out), or every
 * runtime there is: CellB's only where CellB is (`cellb`), and refused when named without it.
 */
export function selectRuntimes(spec: string | undefined, cellb: boolean): RuntimeName[] {
  if (!spec) return ALL.filter((r) => cellb || !ON_CELLB.includes(r));
  const named = spec
    .split(",")
    .map((s) => s.trim())
    .filter((r): r is RuntimeName => ALL.includes(r as RuntimeName));
  const missing = named.filter((r) => ON_CELLB.includes(r));
  if (missing.length && !cellb) {
    throw new Error(
      `FSM_RUNTIMES names ${missing.join(", ")}, but CellB is not there: set FSM_CELLB to the module of its Node entry (@statewalker/cellb/node, built), or install @statewalker/cellb`,
    );
  }
  return named;
}

/**
 * The runtime whose scale sizes and targets (`APP_SCALE`, fsm-process.core's budgets) a runtime is
 * measured with: CellB's run workerd's host, so they have workerd's.
 */
export const scaleRuntimeOf = (name: RuntimeName): "browser" | "node" | "workerd" =>
  ON_CELLB.includes(name) ? "workerd" : (name as "browser" | "node" | "workerd");

/** The runtimes to test: `FSM_RUNTIMES`, or all there are. */
export const RUNTIMES: RuntimeName[] = selectRuntimes(
  process.env.FSM_RUNTIMES,
  cellbEntry() !== undefined,
);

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
   * workerd and cellb: the host Worker's entry, in place of workerd/host.ts (exporting its
   * `FsmEngine`).
   */
  workerdHost?: string;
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
      // Agent states play the processes' scripted stand-ins, as in the browser's Worker.
      agents: (loader) => createAgents({ adapters: { scripted: scriptedAdapter({ loader }) } }),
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

const hostWorkers = new Map<string, Promise<string>>();
const HOST = fileURLToPath(new URL("../workerd/host.ts", import.meta.url));

/** The apps' workerd host (or `entry`) as one ES module (the engine read from its sources). */
function bundleHost(entry = HOST): Promise<string> {
  const known = hostWorkers.get(entry);
  if (known) return known;
  const bundled = esbuild({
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
  }).then((result) => result.outputFiles[0].text);
  hostWorkers.set(entry, bundled);
  return bundled;
}

/** The workerd runtime: the host Worker in Miniflare, its Durable Objects in their own folder. */
async function workerdRuntime(app: string, options: RuntimeOptions = {}): Promise<Runtime> {
  const persist = await mkdtemp(join(tmpdir(), "fsm-app-workerd-"));
  const script = await bundleHost(options.workerdHost);
  let mf: Miniflare | undefined;
  let port = 0;
  let url = "";
  const start = async () => {
    const started = new Miniflare({
      name: "fsm-process-apps",
      modules: [{ type: "ESModule", path: "host.js", contents: script }],
      compatibilityDate: "2025-09-01",
      durableObjects: { ENGINE: { className: "FsmEngine", useSQLite: true } },
      durableObjectsPersist: persist,
      workerLoaders: { LOADER: {} },
      serviceBindings: { ASSETS: assetsOf(app) },
      port,
    });
    const ready = await started.ready;
    mf = started;
    port = Number(ready.port);
    url = `http://localhost:${port}/`;
  };
  await start();
  return {
    name: "workerd",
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

/** CellB's entry and the built project of the host (or `options.workerdHost`) over `app`. */
async function cellbBuilt(app: string, options: RuntimeOptions) {
  const entry = cellbEntry();
  if (!entry) throw new Error("cellb: CellB is not there (FSM_CELLB)");
  const project = await buildCellbProject(entry, app, await bundleHost(options.workerdHost));
  return { entry, project };
}

/**
 * The cellb runtime: the host Worker on CellB in its own process (the spare one started for it),
 * its cells in their own folder.
 */
async function cellbRuntime(app: string, options: RuntimeOptions = {}): Promise<Runtime> {
  const { entry, project } = await cellbBuilt(app, options);
  const cellb = await servedCellb(entry, project);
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
    buildCellbProject(entry, app, await bundleHost(options.workerdHost)),
    buildTab(entry),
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
  const hosted = await hostedSite(browser, site);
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
  if (name === "workerd") return workerdRuntime(app, options);
  if (name === "cellb") return cellbRuntime(app, options);
  return browserRuntime(app);
}
