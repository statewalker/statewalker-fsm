// The site of the `cellb-browser` runtime (test/cellb-browser.ts): its paths and its tab's files,
// defined here only. The Node side serves them (`siteFile`) and bundles the tab's files under these
// names; the tab's scripts (host, ServiceWorker, shard) import their paths from here.

/** Where the site's parts are served. */
export const SITE = {
  /** CellB's router: at the root, so that it controls the whole origin. */
  serviceWorker: "/cellb-sw.js",
  /** The tab's own files. */
  tab: "/__cellb/",
  /** The built project (`cellb build`'s folder). */
  project: "/__cellb/project/",
  /** The router's base path for projects by name (unused: the project is at the root). */
  projects: "/__cellb/projects/",
} as const;

/** The tab's files, by role: their names in the tab's folder, under `SITE.tab`. */
export const TAB_FILES = {
  /** The router's script, served at `SITE.serviceWorker`. */
  serviceWorker: "cellb-sw.js",
  page: "index.html",
  host: "host.js",
  shard: "shard.js",
  isolate: "isolate.js",
  sqliteWasm: "sqlite3.wasm",
  pageScript: "page-websocket.js",
} as const;

/** The URL path of one of the tab's files. */
export const tabPath = (file: (typeof TAB_FILES)[keyof typeof TAB_FILES]) => `${SITE.tab}${file}`;

/** The project's name in the origin (its router key, its OPFS pool). */
export const PROJECT_NAME = "fsm";
