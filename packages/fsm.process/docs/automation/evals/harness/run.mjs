#!/usr/bin/env node
// run.mjs: runs run.ts from source, bundled as the CLI is. RUN_BUNDLE names a bundle made before.
import { existsSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { bundleCli } from "../../../../scripts/cli.mjs";

const here = fileURLToPath(new URL(".", import.meta.url));
process.env.EVALS_DIR = fileURLToPath(new URL("..", import.meta.url));
const out = fileURLToPath(new URL("../../../../tmp/cli/automation-run.mjs", import.meta.url));
if (process.env.BUNDLED !== "1" || !existsSync(out)) await bundleCli(out, `${here}run.ts`);
if (process.argv[2] !== "bundle") {
  const { main } = await import(pathToFileURL(out).href);
  await main(process.argv.slice(2));
}
