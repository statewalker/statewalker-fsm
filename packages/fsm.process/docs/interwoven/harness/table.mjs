#!/usr/bin/env node
// table.mjs: all results in one list, and the money by kind of call, from results/, made/ and cost.jsonl.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "..");
const json = (...f) => JSON.parse(readFileSync(join(root, ...f), "utf8"));
const rows = [];
for (const p of ["checkout", "assembly"])
  for (const id of readdirSync(join(root, "made", p))) {
    if (!existsSync(join(root, "made", p, id, "made.json"))) continue;
    const m = json("made", p, id, "made.json");
    const at = `${p}-${id}${id.includes("-changed") ? "-changed" : ""}.json`;
    const r = existsSync(join(root, "results", at)) ? json("results", at) : {};
    rows.push({
      design: `${p}/${id}`,
      right: r.cases ? `${r.right}/${r.cases}` : "",
      open: r.rightOrArguable ?? "",
      grave: r.grave,
      usd: m.usd,
      sec: m.sec,
      lines: typeof m.lines === "object" ? `+${m.lines.added} -${m.lines.removed}` : m.lines,
    });
  }
console.table(rows);
const reads = readdirSync(join(root, "results"))
  .filter((f) => f.startsWith("read-"))
  .map((f) => json("results", f));
console.table(
  reads.map((r) => ({
    read: `${r.process}/${r.design}`,
    tier: r.tier,
    points: r.points,
    wrong: r.wrong,
    stuck: `${r.stuck}/${r.stuckOf}`,
    chars: r.chars,
  })),
);
const money = {};
for (const l of readFileSync(join(root, "cost.jsonl"), "utf8").trim().split("\n")) {
  const r = JSON.parse(l);
  const kind = r.name.split(" ")[0];
  money[kind] ??= { calls: 0, usd: 0, minutes: 0 };
  money[kind].calls++;
  money[kind].usd += r.usd;
  money[kind].minutes += r.sec / 60;
}
for (const m of Object.values(money))
  for (const k of ["usd", "minutes"]) m[k] = Math.round(m[k] * 100) / 100;
console.table(money);
console.log(
  "all together",
  Object.values(money)
    .reduce((a, m) => a + m.usd, 0)
    .toFixed(2),
);
