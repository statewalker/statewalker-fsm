// The cellb-browser runtime's tab files (cellb-browser.ts), bundled: the ServiceWorker, the host
// page and its script, the shard and isolate workers, SQLite's WebAssembly, CellB's page script.
// A module of its own, without the engine's package, so that the run's global setup bundles them
// too (cellb-prebuild.ts): the engine file's name comes from the one module that defines it.

import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { copyFile, mkdtemp, rename, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, extname, isAbsolute, join } from "node:path";
import { fileURLToPath } from "node:url";
import { build as esbuild } from "esbuild";
import { ENGINE_FILE } from "../../../../packages/fsm-process.core/src/adapters/wire/engine-file.ts";
import { cellbFolder } from "../cellb.ts";
import { TAB_FILES, tabPath } from "./site.ts";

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

/** Bundles the tab's files for CellB at `entry` into the folder `out`. */
async function bundleTab(entry: string, out: string) {
  const { alias, nodePaths, pageScript, sqliteWasm } = browserModules(entry);
  await esbuild({
    entryPoints: {
      [entryOf(TAB_FILES.serviceWorker)]: here("./sw.mjs"),
      [entryOf(TAB_FILES.host)]: here("./host.mjs"),
      [entryOf(TAB_FILES.shard)]: here("./shard.mjs"),
      [entryOf(TAB_FILES.isolate)]: here("./isolate.mjs"),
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
}

/** The tab's files in `cache`, the run's cache: bundled there once, by whoever needs them first. */
async function cachedTab(entry: string, cache: string): Promise<string> {
  const key = createHash("sha256").update(entry).digest("hex").slice(0, 16);
  const dir = join(cache, `tab-${key}`);
  if (existsSync(dir)) return dir;
  // Bundled beside it, then moved into place: a folder there is a whole bundle.
  const out = await mkdtemp(`${dir}.building-`);
  try {
    await bundleTab(entry, out);
    await rename(out, dir);
  } catch (error) {
    if (!existsSync(dir)) throw error; // another process bundled it first: that one serves
  } finally {
    await rm(out, { recursive: true, force: true });
  }
  return dir;
}

const tabs = new Map<string, Promise<string>>();

/**
 * The tab's files for CellB at `entry`, once for the test process: in `cache`, the run's cache
 * (cellb-prebuild.ts), where the run's global setup bundled them; else bundled in the run's
 * folder (`cellbFolder`). Resolves their folder.
 */
export function buildTab(entry: string, cache?: string): Promise<string> {
  const key = `${entry}\0${cache ?? ""}`;
  let built = tabs.get(key);
  if (!built) {
    built = cache
      ? cachedTab(entry, cache)
      : cellbFolder("fsm-app-cellb-tab-").then(async (out) => {
          await bundleTab(entry, out);
          return out;
        });
    tabs.set(key, built);
  }
  return built;
}
