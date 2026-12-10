// Bundles a host script of this folder for a Node process of its own (the killed-host tests).
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

/** A host script of this folder as one ES module runnable by Node (as scripts/cli.mjs bundles the CLI). */
export async function bundleHost(dir: string, fixture: string) {
  const outfile = join(dir, "host.mjs");
  const esbuildPath = fileURLToPath(import.meta.resolve("esbuild"));
  await build({
    entryPoints: [fileURLToPath(new URL(`./${fixture}`, import.meta.url))],
    outfile,
    bundle: true,
    format: "esm",
    platform: "node",
    target: "node22",
    conditions: ["source"],
    plugins: [
      {
        name: "esbuild-by-path",
        setup(b) {
          b.onResolve({ filter: /^esbuild$/ }, () => ({ path: esbuildPath, external: true }));
        },
      },
    ],
    banner: {
      js: 'import { createRequire as __createRequire } from "node:module"; const require = __createRequire(import.meta.url);',
    },
    logLevel: "warning",
  });
  return outfile;
}
