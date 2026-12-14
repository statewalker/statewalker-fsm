// Prints the states a run's root entered, in order, and checks an expected route.
//   node route.mjs <run home> [<path file>]
// The path file's optional "route" lists states that must be entered in this order (others may come between).
// Exit 1 when the route does not match.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const [home, pathFile] = process.argv.slice(2);
const runs = join(home, "runs");
const run = readdirSync(runs).find((name) => !name.startsWith("."));
const log = join(runs, run, "instances", "root", "log");
const entered = [];
for (const file of readdirSync(log).sort())
  for (const line of readFileSync(join(log, file), "utf8").split("\n"))
    if (line.trim()) {
      const entry = JSON.parse(line);
      if (entry.type === "step")
        entered.push(...(entry.to ?? []).filter((s) => !(entry.from ?? []).includes(s)));
    }
const expected = pathFile ? (JSON.parse(readFileSync(pathFile, "utf8")).route ?? []) : [];
let next = 0;
for (const state of entered) if (state === expected[next]) next++;
console.log(`route: ${entered.join(" > ")}`);
if (next < expected.length) {
  console.log(`missing from the expected route, in order: ${expected.slice(next).join(" > ")}`);
  process.exit(1);
}
