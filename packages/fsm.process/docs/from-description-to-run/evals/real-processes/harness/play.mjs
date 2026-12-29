#!/usr/bin/env node
// play.mjs <model tag> <scenario> <case>: bundles play.ts as the CLI is bundled, and runs it.
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { bundleCli } from "../../../../../scripts/cli.mjs";

const here = import.meta.dirname;
process.env.RP_HARNESS = here;
const out = join(process.env.SCRATCH, "bundle", "play.mjs");
await import(pathToFileURL(await bundleCli(out, join(here, "play.ts"))).href);
