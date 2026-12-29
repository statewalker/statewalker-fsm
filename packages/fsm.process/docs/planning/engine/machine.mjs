#!/usr/bin/env node
// machine.mjs: bundles machine.ts as the CLI is bundled, and runs it (see formalize3/formalize.mjs).
import { existsSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { bundleCli } from "../../../scripts/cli.mjs";

const here = fileURLToPath(new URL(".", import.meta.url));
process.env.PLANNING_ENGINE = here;
const out = fileURLToPath(
  new URL(`../../../tmp/cli/${process.env.PLANNING_BUNDLE ?? "planning"}.mjs`, import.meta.url),
);
if (!process.env.PLANNING_BUILT || !existsSync(out)) await bundleCli(out, `${here}machine.ts`);
if (process.argv[2] !== "build") await import(pathToFileURL(out).href);
