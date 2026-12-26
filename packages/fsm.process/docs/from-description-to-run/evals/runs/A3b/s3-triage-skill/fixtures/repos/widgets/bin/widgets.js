#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { toCsv } from "../src/csv.js";
import { list } from "../src/list.js";

const [command, file, ...rest] = process.argv.slice(2);
const option = (name) => (rest.includes(`--${name}`) ? rest[rest.indexOf(`--${name}`) + 1] : undefined);
if (!file || !["list", "export"].includes(command)) {
  console.error("usage: widgets list <file> [--sort price|name]\n       widgets export <file>");
  process.exit(2);
}
const widgets = JSON.parse(readFileSync(file, "utf8"));
console.log(command === "export" ? toCsv(widgets) : list(widgets, { sort: option("sort"), limit: Number(option("limit")) }));
