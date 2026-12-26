#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { toCsv } from "./formats/csv.js";
import { toJson } from "./formats/json.js";
import { toTable } from "./formats/table.js";

const FORMATS = { csv: toCsv, json: toJson, table: toTable };

const args = process.argv.slice(2);
const at = args.indexOf("--format");
const format = at >= 0 ? args[at + 1] : "table";
const file = args.find((a, i) => !a.startsWith("--") && i !== at + 1) ?? args[0];

if (!file || !FORMATS[format]) {
  console.error("usage: tally <ledger.json> [--format table|csv|json]");
  process.exit(2);
}
console.log(FORMATS[format](JSON.parse(readFileSync(file, "utf8"))));
