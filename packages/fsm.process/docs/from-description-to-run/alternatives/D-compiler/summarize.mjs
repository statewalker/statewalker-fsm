// summarize.mjs <tag>…: markdown tables of staged D runs (evals/runs/<tag>/<scenario>/): score, C9, machine time,
// cost, calls, reworks; and the model's size next to the generated library's.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const runs = join(dirname(fileURLToPath(import.meta.url)), "../../evals/runs");
const read = (f) => (existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : undefined);
const tags = process.argv.slice(2);
const rows = [];
for (const tag of tags) for (const sc of readdirSync(join(runs, tag)).sort()) {
  const d = join(runs, tag, sc);
  const ev = read(join(d, "evaluation.json")) ?? {};
  const mt = read(join(d, "logs/metrics.json")) ?? {};
  const cp = read(join(d, "logs/compile.json")) ?? {};
  rows.push({ tag, sc, ev, mt, st: cp.stats ?? {} });
}
console.log("| run | scenario | score | C9 | machine | cost | calls | reworks | validate | checks | end |");
console.log("| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |");
for (const r of rows) console.log(`| ${r.tag} | ${r.sc.split("-")[0]} | ${r.ev.total ?? "-"} | ${String(r.ev.C9 ?? "-").split(" ")[0]} | ${r.mt.machineSec ? (r.mt.machineSec / 60).toFixed(1) + " min" : "-"} | $${r.mt.costUsd ?? "-"} | ${r.mt.agentCalls ?? "-"} | ${r.mt.reworkCalls ?? "-"} | ${r.mt.compileChecks ?? "-"} | ${r.mt.checkRuns ?? "-"} | ${r.mt.end ?? "-"} |`);
for (const tag of tags) {
  const rs = rows.filter((r) => r.tag === tag);
  const tot = rs.reduce((n, r) => n + (r.ev.total ?? 0), 0);
  const sec = rs.reduce((n, r) => n + (r.mt.machineSec ?? 0), 0);
  const usd = rs.reduce((n, r) => n + (r.mt.costUsd ?? 0), 0);
  console.log(`\n${tag}: ${tot}/${rs.length * 24}, machine ${(sec / 60).toFixed(1)} min, $${usd.toFixed(2)}`);
}
console.log("\n| run | scenario | model lines | processes | leaves (agent) | states | generated files | generated lines | paths | ratio |");
console.log("| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |");
for (const r of rows) if (r.st.modelLines) console.log(`| ${r.tag} | ${r.sc.split("-")[0]} | ${r.st.modelLines} | ${r.st.processes} | ${r.st.leaves} (${r.st.agentStates}) | ${r.st.states} | ${r.st.generatedFiles} | ${r.st.generatedLines} | ${r.st.paths} | ${(r.st.generatedLines / r.st.modelLines).toFixed(1)}× |`);
