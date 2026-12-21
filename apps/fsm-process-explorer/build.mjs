// Builds the explorer into dist/ (or `--outdir`): the library's file (src/library-file.ts: the
// sample library processes/, or `--library <dir>`, e.g. fsm.process's examples), the page
// and the engine's Worker bundled by esbuild, every workspace package read
// from its sources (the `source` export condition). `--serve [port]` then serves it on
// localhost (OPFS and Web Locks need a secure context, which localhost is).

import { execFile } from "node:child_process";
import { cp, mkdir, readFile, rm, stat } from "node:fs/promises";
import { createServer } from "node:http";
import { dirname, extname, join, normalize, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { promisify } from "node:util";
import * as esbuild from "esbuild";

const here = dirname(fileURLToPath(import.meta.url));

/**
 * Builds the app into `outdir`, with the process library `library`; resolves the directory.
 * `production` (default: `minify`) builds React for production; the tests' build asks for it
 * unminified: React's development build adds its own checks and render logging to the script
 * time the tests' time budget measures (statewalker/statewalker-fsm#450, as the debugger in #435).
 */
export async function build({
  outdir = join(here, "dist"),
  minify = false,
  production = minify,
  library = join(here, "processes"),
} = {}) {
  await rm(outdir, { recursive: true, force: true });
  await mkdir(outdir, { recursive: true });

  // The library, built in Node by the engine's own build (bundled first: it is TypeScript).
  const tool = join(here, ".build", "library.mjs");
  await esbuild.build({
    entryPoints: [join(here, "scripts", "library.ts")],
    bundle: true,
    platform: "node",
    format: "esm",
    outfile: tool,
    conditions: ["source"],
    external: ["esbuild"],
    banner: {
      js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);",
    },
    logLevel: "error",
  });
  const { writeLibrary } = await import(`${pathToFileURL(tool).href}?${Date.now()}`);
  await writeLibrary(library, outdir);

  // The page and the engine's Worker.
  await esbuild.build({
    entryPoints: {
      main: join(here, "src", "main.tsx"),
      "engine.worker": join(here, "src", "engine.worker.ts"),
    },
    bundle: true,
    format: "esm",
    platform: "browser",
    target: "es2022",
    outdir,
    conditions: ["source"],
    jsx: "automatic",
    sourcemap: true,
    minify,
    define: { "process.env.NODE_ENV": JSON.stringify(production ? "production" : "development") },
    logLevel: "error",
  });
  await cp(join(here, "src", "index.html"), join(outdir, "index.html"));
  await buildCss(here, join(outdir, "styles.css"), { minify });
  return outdir;
}

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".map": "application/json",
};

/** Serves `dir` on localhost; resolves the server and its URL. */
/**
 * Builds an app's page styles, `<app>/src/styles.css`, with the Tailwind v4 CLI (the app's own
 * devDependency): the utility classes the app and the view packages use, over the theme tokens.
 */
export async function buildCss(app, outfile, { minify = false } = {}) {
  const cli = join(app, "node_modules", ".bin", "tailwindcss");
  const args = [
    "-i",
    join(app, "src", "styles.css"),
    "-o",
    outfile,
    ...(minify ? ["--minify"] : []),
  ];
  await promisify(execFile)(cli, args, { cwd: app });
}

export function serve(dir, port = 0) {
  const server = createServer(async (req, res) => {
    const path = normalize(decodeURIComponent(new URL(req.url ?? "/", "http://x").pathname));
    const file = join(dir, path === "/" ? "index.html" : path);
    if (!file.startsWith(dir)) return void res.writeHead(403).end();
    try {
      if (!(await stat(file)).isFile()) throw new Error("not a file");
      res.writeHead(200, {
        "content-type": TYPES[extname(file)] ?? "application/octet-stream",
        "x-content-type-options": "nosniff",
        "cache-control": "no-store",
      });
      res.end(await readFile(file));
    } catch {
      res.writeHead(404).end();
    }
  });
  return new Promise((resolve) => {
    server.listen(port, "127.0.0.1", () => {
      const { port: actual } = server.address();
      resolve({ server, url: `http://localhost:${actual}/` });
    });
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  const outIndex = args.indexOf("--outdir");
  const libraryIndex = args.indexOf("--library");
  const outdir = await build({
    ...(outIndex >= 0 ? { outdir: args[outIndex + 1] } : {}),
    ...(libraryIndex >= 0 ? { library: resolve(args[libraryIndex + 1]) } : {}),
    minify: args.includes("--minify"),
  });
  console.log(`built ${outdir}`);
  const serveIndex = args.indexOf("--serve");
  if (serveIndex >= 0) {
    const { url } = await serve(outdir, Number(args[serveIndex + 1]) || 5173);
    console.log(`serving ${url}`);
  }
}
