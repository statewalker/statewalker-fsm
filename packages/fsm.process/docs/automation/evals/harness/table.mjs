#!/usr/bin/env node
// table.mjs <runs folder> [<out.jsonl>]: the rows of all runs as one table by side and workflow, and what was wrong.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [runs, out] = process.argv.slice(2);
const rows = readdirSync(runs, { recursive: true })
  .filter((f) => f.endsWith("/row.json") && !f.includes("/work"))
  .sort()
  .map((f) => ({
    run: f.replace(/\/row\.json$/, ""),
    ...JSON.parse(readFileSync(join(runs, f), "utf8")),
  }));
if (out) writeFileSync(out, rows.map((r) => `${JSON.stringify(r)}\n`).join(""));
const groups = Map.groupBy(rows, (r) => r.run.split("/").slice(0, 2).join(" "));
const mean = (l, k) => l.reduce((a, r) => a + r[k], 0) / l.length;
console.log(
  "| side, workflow | runs right | facts held | grave faults | USD a run | seconds of work |",
);
console.log("| --- | --- | --- | --- | --- | --- |");
for (const [k, l] of groups) {
  const facts = l.flatMap((r) => Object.entries(r.facts));
  console.log(
    `| ${k} | ${l.filter((r) => r.right).length} of ${l.length} | ${facts.filter((f) => f[1]).length} of ${facts.length} | ${facts.filter((f) => !f[1] && f[0].startsWith("!")).length} | ${mean(l, "usd").toFixed(4)} | ${mean(l, "sec").toFixed(1)} |`,
  );
}
for (const r of rows.filter((x) => !x.right))
  console.log(
    `- ${r.run}: ${Object.entries(r.facts)
      .filter((f) => !f[1])
      .map((f) => f[0])
      .join("; ")} (${r.ends.join(" / ")})${r.problem ? ` ${r.problem}` : ""}`,
  );
