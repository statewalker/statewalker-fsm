#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { toCsv } from "../src/export.js";
import { frostDay } from "../src/frost.js";
import { toPaper } from "../src/print.js";
import { rowsThatFit } from "../src/spacing.js";

const [command, ...args] = process.argv.slice(2);
const plan = () => JSON.parse(readFileSync(args[0], "utf8"));
const commands = {
  day: () => frostDay(args[0]),
  rows: () => rowsThatFit(Number(args[0]), Number(args[1])),
  export: () => toCsv(plan()),
  print: () => toPaper(plan()),
};
if (!commands[command]) {
  console.error("usage: garden day|rows|export|print …");
  process.exit(2);
}
console.log(commands[command]());
