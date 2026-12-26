#!/usr/bin/env node
import { toIcs } from "./ics.js";
import { nextWatering, plan } from "./schedule.js";

const [command, plant, ...rest] = process.argv.slice(2);
const at = rest.indexOf("--last");
const last = at < 0 ? undefined : rest[at + 1];

if (!["next", "export"].includes(command) || !plant || !/^\d{4}-\d\d-\d\d$/.test(last ?? "")) {
  console.error("usage: sprout next|export <plant> --last YYYY-MM-DD (next: --json for a JSON object)");
  process.exit(2);
}
try {
  const date = command === "next" ? nextWatering(plant, last) : undefined;
  if (date) console.log(rest.includes("--json") ? JSON.stringify({ plant, next: date }) : date);
  else console.log(toIcs(plant, plan(plant, last)));
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
