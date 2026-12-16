// Builds the debugger into dist/ (or `--outdir`): the library's file (the sample library
// processes/, or `--library <dir>`, e.g. fsm.process's examples), the page and the
// engine's Worker bundled by esbuild, every workspace package read from
// its sources (the `source` export condition). The library file's build and the static server
// are the explorer's (apps/fsm-process-explorer): one owner each. `--serve [port]` then serves it
// on localhost (OPFS and Web Locks need a secure context, which localhost is).
import { cp, mkdir, rm } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { buildCss, serve } from "@statewalker/fsm-process-explorer/build.mjs";
import * as esbuild from "esbuild";

const here = dirname(fileURLToPath(import.meta.url));
const explorer = dirname(
  fileURLToPath(import.meta.resolve("@statewalker/fsm-process-explorer/build.mjs")),
);

export { serve };

/**
 * Builds the app into `outdir`, with the process library `library`; resolves the directory.
 * `production` (default: `minify`) builds React for production; the tests' build asks for it
 * unminified: React's development build spends about twice the script time rendering, which the
 * tests' time budget then measured in place of the app's own (#435).
 */
export async function build({
  outdir = join(here, "dist"),
  minify = false,
  production = minify,
  library = join(here, "processes"),
} = {}) {
  await rm(outdir, { recursive: true, force: true });
  await mkdir(outdir, { recursive: true });

  // The library, built in Node by the engine's own build (the explorer's script, bundled first).
  const tool = join(here, ".build", "library.mjs");
  await esbuild.build({
    entryPoints: [join(explorer, "scripts", "library.ts")],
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
    const { url } = await serve(outdir, Number(args[serveIndex + 1]) || 5174);
    console.log(`serving ${url}`);
  }
}
