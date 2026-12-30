#!/usr/bin/env node
// run.mjs <file.ts> [arguments]: bundles a script of this folder as the engine's own CLI is bundled, and runs it.
import { mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { bundleCli } from "../../../scripts/cli.mjs";

process.env.SMALL_GUIDE = import.meta.dirname;
const [, , file, ...args] = process.argv;
const out = join(process.env.SCRATCH ?? tmpdir(), "small-guide-bundle");
mkdirSync(out, { recursive: true });
process.argv = [process.argv[0], file, ...args];
await import(
  pathToFileURL(
    await bundleCli(join(out, `${basename(file, ".ts")}-${process.pid}.mjs`), resolve(file)),
  ).href
);
