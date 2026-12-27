#!/usr/bin/env node
// formalize.mjs: runs formalize.ts from source, bundled as the CLI is (scripts/cli.mjs): Node alone does not run the
// engine's sources. The bundle is imported, not started, so no module in it takes itself for the command.
import { fileURLToPath, pathToFileURL } from "node:url";
import { bundleCli } from "../../../scripts/cli.mjs";

const here = fileURLToPath(new URL(".", import.meta.url));
process.env.FORMALIZE3_DIR = here;
const out = fileURLToPath(new URL("../../../tmp/cli/formalize.mjs", import.meta.url));
const { main } = await import(pathToFileURL(await bundleCli(out, `${here}formalize.ts`)).href);
await main(process.argv.slice(2));
