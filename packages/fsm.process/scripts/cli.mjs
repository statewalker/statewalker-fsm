#!/usr/bin/env node
// The `fsm-process` CLI from source, with no build and no tsx: `pnpm cli <command>` bundles
// src/node/bin.ts with esbuild (the package's own dependency) and runs the bundle with Node.
// Node alone does not run the sources: they read the workspace packages through their `source`
// export condition, which the bundle resolves.
// Tests that need the CLI in a process of its own call `bundleCli` (test/node/cli-from-source.test.ts).
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { realpathSync } from "node:fs";
import { rename, rm } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const entry = fileURLToPath(new URL("../src/node/bin.ts", import.meta.url));
const esbuildPath = fileURLToPath(import.meta.resolve("esbuild"));
const defaultOutfile = fileURLToPath(new URL("../tmp/cli/bin.mjs", import.meta.url));

/**
 * Bundles the CLI's sources into one ES module at `outfile` and returns its path. Workspace and
 * source-only packages are read from their sources (the `source` condition); esbuild stays an
 * import of this package's copy, since the CLI's builds load its native binary.
 * `from` bundles another entry the same way (scripts/example.mjs: examples/run.ts).
 * The bundle is written to a file of its own, then renamed to `outfile`: calls made at once never
 * run a file another call is still writing (statewalker/statewalker-fsm#303).
 * @param {string} [outfile]
 * @param {string} [from]
 * @returns {Promise<string>}
 */
export async function bundleCli(outfile = defaultOutfile, from = entry) {
  const written = `${outfile}.${randomUUID()}.tmp.mjs`;
  try {
    await bundleTo(written, from);
    await rename(written, outfile);
  } finally {
    await rm(written, { force: true });
  }
  return outfile;
}

/** @param {string} outfile @param {string} from */
async function bundleTo(outfile, from) {
  await build({
    entryPoints: [from],
    outfile,
    bundle: true,
    format: "esm",
    platform: "node",
    target: "node22",
    conditions: ["source"],
    // esbuild stays outside, imported by this package's path, so the bundle runs from anywhere.
    plugins: [
      {
        name: "esbuild-by-path",
        setup(b) {
          b.onResolve({ filter: /^esbuild$/ }, () => ({ path: esbuildPath, external: true }));
        },
      },
    ],
    // Bundled CommonJS dependencies `require` Node's modules, which an ES module has no `require`
    // for.
    banner: {
      js: 'import { createRequire as __createRequire } from "node:module"; const require = __createRequire(import.meta.url);',
    },
    sourcemap: "inline",
    logLevel: "warning",
  });
}

const isProgram = () => {
  try {
    return realpathSync(process.argv[1] ?? "") === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
};

if (isProgram()) {
  const bin = await bundleCli();
  const child = spawn(process.execPath, ["--enable-source-maps", bin, ...process.argv.slice(2)], {
    stdio: "inherit",
  });
  child.on("exit", (code, signal) => process.exit(signal ? 1 : (code ?? 1)));
}
