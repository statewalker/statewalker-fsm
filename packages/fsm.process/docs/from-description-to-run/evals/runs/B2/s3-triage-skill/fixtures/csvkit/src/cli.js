#!/usr/bin/env node
// Reads CSV from standard input (or a file) and prints JSON.
import { existsSync, readFileSync } from "node:fs";
import { parse } from "./parse.js";

const [arg] = process.argv.slice(2);
if (arg === "--version") console.log(JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")).version);
else if (arg && !existsSync(arg)) console.error(`no such file: ${arg}`);
else console.log(JSON.stringify(parse(readFileSync(arg ?? 0, "utf8"))));
