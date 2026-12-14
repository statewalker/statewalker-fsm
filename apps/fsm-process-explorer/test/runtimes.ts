// The runtimes an app's end-to-end tests run its engine on (statewalker/statewalker-root#768),
// one suite per runtime over the same built app:
//
//   browser   the page's own Worker (OPFS, Web Locks): a static server, nothing else
//   node      a Node host (`createNodeHost`) behind the Node engine server (`serveEngine`), which
//             serves the app, the engine file and the engine's WebSocket; a fresh home per test
//   workerd   the apps' workerd host (workerd/host.ts) in Miniflare: the app from its assets, the
//             engine file, and the engine object (one Durable Object hosting the whole engine);
//             fresh storage per test
//   cellb     the same host on CellB (test/cellb.ts), in a Node process of its own; only where CellB
//             is (`FSM_CELLB`, or the package installed): cellb.dev's CI runs it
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
import { WebSocketServer } from "ws";
// @ts-expect-error: a plain ES module without declarations
import { serve } from "../build.mjs";
import { decodeLibrary, LIBRARY_FILE } from "../src/library-file.ts";
import { buildCellbProject, cellbEntry, removeCellbFolder, startCellb } from "./cellb.ts";

export type RuntimeName = "browser" | "node" | "workerd" | "cellb";

const ALL: RuntimeName[] = ["browser", "node", "workerd", "cellb"];

/**
 * The runtimes named in `spec` (`FSM_RUNTIMES`: comma-separated, unknown names left out), or every
 * runtime there is: `cellb` only where CellB is (`cellb`), and refused when named without it.
 */
export function selectRuntimes(spec: string | undefined, cellb: boolean): RuntimeName[] {
  if (!spec) return ALL.filter((r) => r !== "cellb" || cellb);
  const named = spec
    .split(",")
    .map((s) => s.trim())
    .filter((r): r is RuntimeName => ALL.includes(r as RuntimeName));
  if (named.includes("cellb") && !cellb) {
    throw new Error(
      "FSM_RUNTIMES names cellb, but CellB is not there: set FSM_CELLB to the module of its Node entry (@statewalker/cellb/node, built), or install @statewalker/cellb",
    );
  }
  return named;
}

/**
 * The runtime whose scale sizes and targets (`APP_SCALE`, fsm-process.core's budgets) a runtime is
 * measured with: cellb runs workerd's host, so it has workerd's.
 */
export const scaleRuntimeOf = (name: RuntimeName): Exclude<RuntimeName, "cellb"> =>
  name === "cellb" ? "workerd" : name;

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
  close(): Promise<void>;
};

/** What a test may give a runtime before its engine starts (the scale tests' seeds). */
export type RuntimeOptions = {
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

/** The cellb runtime: the host Worker on CellB in its own process, its cells in their own folder. */
async function cellbRuntime(app: string, options: RuntimeOptions = {}): Promise<Runtime> {
  const entry = cellbEntry();
  if (!entry) throw new Error("cellb: CellB is not there (FSM_CELLB)");
  const project = await buildCellbProject(entry, app, await bundleHost(options.workerdHost));
  const data = await mkdtemp(join(tmpdir(), "fsm-app-cellb-"));
  let cellb = await startCellb({ entry, project, data, port: 0 });
  const port = cellb.port;
  return {
    name: "cellb",
    url: `http://localhost:${port}/`,
    async restart() {
      await cellb.close();
      cellb = await startCellb({ entry, project, data, port });
    },
    async close() {
      await cellb.close();
      await removeCellbFolder(data);
    },
  };
}

/** Starts `name`'s engine over the built app in `app`. */
export function startRuntime(
  name: RuntimeName,
  app: string,
  options: RuntimeOptions = {},
): Promise<Runtime> {
  if (name === "node") return nodeRuntime(app, options);
  if (name === "workerd") return workerdRuntime(app, options);
  if (name === "cellb") return cellbRuntime(app, options);
  return browserRuntime(app);
}
