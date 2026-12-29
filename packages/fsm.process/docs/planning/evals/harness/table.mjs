#!/usr/bin/env node
// table.mjs <results file> [n]: the rows of one file as Markdown tables, by prompt and by side; the first n runs only.
import { readFileSync } from "node:fs";

const rows = readFileSync(process.argv[2], "utf8")
  .trim()
  .split("\n")
  .map((l) => JSON.parse(l))
  .filter((r) => Number(r.n) <= Number(process.argv[3] ?? 99));
const sides = [...new Set(rows.map((r) => r.side))].sort();
const prompts = [...new Set(rows.map((r) => r.prompt))];
const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;
const share = (r) => {
  const [a, b] = r.held.split("/").map(Number);
  return a / b;
};
const line = (cells) => console.log(`| ${cells.join(" | ")} |`);
const cell = (list) => {
  if (!list.length) return "–";
  const right = list.filter((r) => r.right).length;
  const usd = mean(list.map((r) => r.usd)).toFixed(3);
  return `${right}/${list.length}, $${usd}, ${Math.round(mean(list.map((r) => r.sec)))} s`;
};

line(["prompt", ...sides]);
line(["---", ...sides.map(() => "---")]);
for (const p of prompts)
  line([p, ...sides.map((s) => cell(rows.filter((r) => r.side === s && r.prompt === p)))]);

console.log("");
line(["side", "right", "checks held", "$ a run", "s a run", "calls"]);
line(["---", "---", "---", "---", "---", "---"]);
for (const s of sides) {
  const list = rows.filter((r) => r.side === s);
  line([
    s,
    `${list.filter((r) => r.right).length} of ${list.length}`,
    `${(100 * mean(list.map(share))).toFixed(1)}%`,
    mean(list.map((r) => r.usd)).toFixed(4),
    Math.round(mean(list.map((r) => r.sec))),
    mean(list.map((r) => r.calls)).toFixed(1),
  ]);
}

console.log("\nNot right:");
for (const r of rows.filter((x) => !x.right))
  console.log(
    `- ${r.side} ${r.prompt} ${r.n}: ${r.held}, ${r.broken.join("; ")} (end: ${r.end})`,
  );

const tune = rows.filter((r) => r.measurements);
if (tune.length) {
  console.log("");
  line(["tune-lost", "measurements", "repeated after the loss", "first good one"]);
  line(["---", "---", "---", "---"]);
  for (const r of tune) line([`${r.side} ${r.n}`, r.measurements, r.repeated, r.firstGood]);
}
