#!/usr/bin/env node
// start.mjs <file.ts> [args]: runs a TypeScript file of this folder from the engine's sources, as the CLI does.
import { basename, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { bundleCli } from "../../../../scripts/cli.mjs";

const here = fileURLToPath(new URL(".", import.meta.url));
const file = process.argv[2];
process.env.FOLLOW_DIR = here;
const out = fileURLToPath(
  new URL(`../../../../tmp/cli/follow-${basename(file, ".ts")}.mjs`, import.meta.url),
);
await import(pathToFileURL(await bundleCli(out, join(here, file))).href);
