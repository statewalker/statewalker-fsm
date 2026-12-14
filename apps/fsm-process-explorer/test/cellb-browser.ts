// The `cellb-browser` runtime (statewalker/statewalker-root#778): the apps' workerd host
// (workerd/host.ts) run unchanged on CellB in a browser tab. A static server serves a site of
// three parts, and nothing else:
//
//   /cellb-sw.js           CellB's router as the origin's ServiceWorker (cellb-browser/sw.mjs):
//                          every other path goes to the project the host tab runs
//   /__cellb/              the host tab (cellb-browser/host.mjs), its shard worker (the project on
//                          SQLite WASM in OPFS), the isolate worker of the Worker Loader, SQLite's
//                          WebAssembly, CellB's page script (the app's WebSockets)
//   /__cellb/project/      the host as `cellb build` writes it (test/cellb.ts), the app its assets
//
// The runtime makes the test's browser context with the host tab in it; the test opens the app at
// `/` in that context: the ServiceWorker serves the app's files and its engine file from the
// project, and the app's WebSocket reaches the engine object through the ServiceWorker. Starting
// the host tab takes about 0.7 s (most of it CellB starting the project in a fresh OPFS pool), so
// a spare one, a context of its own on a fresh origin, is made while a test runs, for the next
// test (`sparePool`), as Miniflare's process or CellB's isolates are kept warm. Like `cellb`, the runtime is
// there only where CellB is (`FSM_CELLB`, or the package installed); its browser modules are read
// beside its Node entry.
//
// The one place the site's layout is decided: cellb-browser/site.ts, which `siteFile`, the bundle
// of the tab's files and the tab's scripts all read.

import { rmSync } from "node:fs";
import { copyFile, mkdtemp, readFile, stat, writeFile } from "node:fs/promises";
import { createServer, type Server } from "node:http";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, extname, isAbsolute, join } from "node:path";
import { fileURLToPath } from "node:url";
import { ENGINE_FILE } from "@statewalker/fsm-process.core";
import { build as esbuild } from "esbuild";
import type { Browser, BrowserContext, Page } from "playwright";
import { SITE, TAB_FILES, tabPath } from "./cellb-browser/site.ts";

/** Where the site's files are: the tab's (bundled once) and the built project's. */
export type CellbSite = { tab: string; project: string };

/** The file the site serves at `path`, or none (the project answers it, in the tab). */
export function siteFile(site: CellbSite, path: string): string | undefined {
  if (path.split("/").some((segment) => segment === "..")) return undefined;
  if (path === SITE.serviceWorker) return join(site.tab, TAB_FILES.serviceWorker);
  if (path.startsWith(SITE.project)) return join(site.project, path.slice(SITE.project.length));
  if (path === SITE.tab) return join(site.tab, TAB_FILES.page);
  if (path.startsWith(SITE.tab)) return join(site.tab, path.slice(SITE.tab.length));
  return undefined;
}

const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".map": "application/json",
  ".wasm": "application/wasm",
};

/** Serves `site` on localhost (any port); resolves its URL and how to stop it. */
export function serveSite(site: CellbSite): Promise<{ url: string; close(): void }> {
  const server: Server = createServer(async (req, res) => {
    const file = siteFile(site, decodeURIComponent(new URL(req.url ?? "/", "http://x").pathname));
    try {
      if (!file || !(await stat(file)).isFile()) throw new Error("no file");
      res.writeHead(200, {
        "content-type": TYPES[extname(file)] ?? "application/octet-stream",
        "cache-control": "no-store",
      });
      res.end(await readFile(file));
    } catch {
      res.writeHead(404).end();
    }
  });
  // A spare's server must not keep the test process alive.
  server.unref();
  return new Promise((done) => {
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address() as { port: number };
      done({
        url: `http://localhost:${port}/`,
        close() {
          server.closeAllConnections();
          server.close();
        },
      });
    });
  });
}

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url));

/**
 * CellB's browser modules beside its Node entry `entry` (a path, or the installed package's
 * `@statewalker/cellb/node`), and its own dependencies (SQLite WASM, webrun-http-browser).
 */
function browserModules(entry: string) {
  const file = isAbsolute(entry) ? entry : fileURLToPath(import.meta.resolve(entry));
  const dist = dirname(file);
  const ext = extname(file);
  return {
    alias: {
      "@statewalker/cellb/tabs": join(dist, `tabs${ext}`),
      "@statewalker/cellb/browser": join(dist, `browser${ext}`),
      "@statewalker/cellb/isolate-worker": join(dist, "isolate", `isolate-worker${ext}`),
    },
    nodePaths: [join(dirname(dist), "node_modules")],
    pageScript: join(dist, "page-websocket.global.js"),
    sqliteWasm: join(
      dirname(createRequire(file).resolve("@sqlite.org/sqlite-wasm")),
      "sqlite3.wasm",
    ),
  };
}

/** esbuild's entry name of a bundled tab file (`host.js` → `host`). */
const entryOf = (file: string) => file.replace(/\.js$/, "");

const HOST_PAGE = `<!doctype html>
<meta charset="utf-8">
<title>FSM apps on CellB</title>
<body data-ready-path="/${ENGINE_FILE}">The FSM apps' host runs on CellB in this tab.<script type="module" src="${tabPath(TAB_FILES.host)}"></script></body>
`;

const tabs = new Map<string, Promise<string>>();
const tabFolders: string[] = [];
process.once("exit", () => {
  for (const dir of tabFolders) rmSync(dir, { recursive: true, force: true });
});

/**
 * The tab's files for CellB at `entry`, bundled once for the test process: the ServiceWorker, the
 * host page and its script, the shard and isolate workers, SQLite's WebAssembly, CellB's page
 * script. Resolves their folder.
 */
export function buildTab(entry: string): Promise<string> {
  let built = tabs.get(entry);
  if (!built) {
    built = (async () => {
      const { alias, nodePaths, pageScript, sqliteWasm } = browserModules(entry);
      const out = await mkdtemp(join(tmpdir(), "fsm-app-cellb-tab-"));
      tabFolders.push(out);
      await esbuild({
        entryPoints: {
          [entryOf(TAB_FILES.serviceWorker)]: here("./cellb-browser/sw.mjs"),
          [entryOf(TAB_FILES.host)]: here("./cellb-browser/host.mjs"),
          [entryOf(TAB_FILES.shard)]: here("./cellb-browser/shard.mjs"),
          [entryOf(TAB_FILES.isolate)]: here("./cellb-browser/isolate.mjs"),
        },
        outdir: out,
        bundle: true,
        format: "esm",
        platform: "browser",
        target: "es2022",
        alias,
        nodePaths,
        logLevel: "error",
      });
      await writeFile(join(out, TAB_FILES.page), HOST_PAGE);
      await copyFile(sqliteWasm, join(out, TAB_FILES.sqliteWasm));
      await copyFile(pageScript, join(out, TAB_FILES.pageScript));
      return out;
    })();
    tabs.set(entry, built);
  }
  return built;
}

/** How long the host tab may take to run the project (ms). */
const HOST_MS = 30_000;

/** The host tab: the project running in a page of the app's browser context. */
export type HostTab = {
  /** Closes the project and runs it again on the same cells, in the same tab. */
  restart(): Promise<void>;
  /** Posts `body` to `path` of the project, from the tab; resolves the answer's status and text. */
  post(path: string, body: string): Promise<{ status: number; text: string }>;
  close(): Promise<void>;
};

type HostCalls = {
  cellbHost: { restart(): Promise<void>; close(): Promise<void> };
};

/** Waits until the host tab `page` runs the project, or says why it cannot. */
async function ready(page: Page) {
  const handle = await page.waitForFunction(
    () => document.body?.dataset.ready ?? document.body?.dataset.error,
    undefined,
    { timeout: HOST_MS },
  );
  const state = await handle.jsonValue();
  if (state !== "true") throw new Error(`cellb-browser: the host tab failed: ${state}`);
}

/** Opens the host tab of the site at `url` in `context`, once it runs the project. */
export async function openHostTab(context: BrowserContext, url: string): Promise<HostTab> {
  const page = await context.newPage();
  await page.goto(new URL(SITE.tab, url).href);
  await ready(page);
  return {
    restart: () => page.evaluate(() => (globalThis as unknown as HostCalls).cellbHost.restart()),
    post: (path, body) =>
      page.evaluate(
        async ([at, text]) => {
          const response = await fetch(at, { method: "POST", body: text });
          return { status: response.status, text: await response.text() };
        },
        [path, body] as const,
      ),
    async close() {
      if (page.isClosed()) return;
      await page
        .evaluate(() => (globalThis as unknown as HostCalls).cellbHost.close())
        .catch(() => {});
      await page.close();
    },
  };
}

/** A pool of one spare: `take(key)` gives the spare made for `key` and makes the next one. */
export function sparePool<T>(
  make: (key: string) => Promise<T>,
  discard: (made: T) => Promise<void>,
) {
  let spare: { key: string; made: Promise<T> } | undefined;
  const drop = (made: Promise<T>) =>
    void made.then(
      (m) => discard(m).catch(() => {}),
      () => {},
    );
  return {
    async take(key: string): Promise<T> {
      const ready = spare?.key === key ? spare.made : undefined;
      if (spare && !ready) drop(spare.made);
      spare = undefined;
      // A spare that failed is no answer: a fresh one is, or its error.
      const taken = ready ? await ready.catch(() => make(key)) : await make(key);
      const next = make(key);
      next.catch(() => {});
      spare = { key, made: next };
      return taken;
    },
    /** Makes the spare for `key` (and waits for it) unless there is one; a failure is the take's. */
    async prepare(key: string): Promise<void> {
      if (spare?.key !== key) {
        if (spare) drop(spare.made);
        const made = make(key);
        made.catch(() => {});
        spare = { key, made };
      }
      await spare.made.catch(() => {});
    },
    async close() {
      if (spare) drop(spare.made);
      spare = undefined;
    },
  };
}

/** The site's project running in the host tab of a browser context of its own. */
export type HostedSite = {
  readonly url: string;
  /** The browser context of the host tab: the test opens the app in it. */
  readonly context: BrowserContext;
  readonly host: HostTab;
  close(): Promise<void>;
};

/** Serves `site` and runs its project in a host tab of a new context of `browser`. */
async function hostSite(browser: Browser, site: CellbSite): Promise<HostedSite> {
  const served = await serveSite(site);
  const context = await browser.newContext();
  const close = async () => {
    await context.close().catch(() => {});
    served.close();
  };
  try {
    const host = await openHostTab(context, served.url);
    return { url: served.url, context, host, close };
  } catch (error) {
    await close();
    throw error;
  }
}

const spares = new WeakMap<Browser, ReturnType<typeof sparePool<HostedSite>>>();

/** The spare pool of `browser`'s hosted sites. */
function sparesOf(browser: Browser) {
  let pool = spares.get(browser);
  if (!pool) {
    pool = sparePool(
      (key) => hostSite(browser, JSON.parse(key) as CellbSite),
      (hosted) => hosted.close(),
    );
    spares.set(browser, pool);
  }
  return pool;
}

/**
 * `site`'s project running in a host tab of a new context of `browser`: the spare one made while
 * the previous test ran, when there is one for `site`.
 */
export const hostedSite = (browser: Browser, site: CellbSite): Promise<HostedSite> =>
  sparesOf(browser).take(JSON.stringify(site));

/** Makes the spare hosted site for `site` in `browser` ahead of the first test that takes it. */
export const prepareHostedSite = (browser: Browser, site: CellbSite): Promise<void> =>
  sparesOf(browser).prepare(JSON.stringify(site));
