// costs.mjs <.p dir>: per call: cost (own), raw total, turns, seconds, models, compile --check and check.sh runs
import { readFileSync, existsSync } from "node:fs";
const L = process.argv[2];
const load = (n) => existsSync(`${L}/${n}.jsonl`) ? readFileSync(`${L}/${n}.jsonl`, "utf8").split("\n").filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean) : null;
const calls = ["model", "expert", "p3fix", "p4r1", "p4r2"];
const base = { model: null, expert: null, p3fix: "model", p4r1: "model", p4r2: "p4r1" };
const out = {};
for (const c of calls) {
  const ls = load(c); if (!ls) continue;
  const r = [...ls].reverse().find((m) => m.type === "result");
  const tools = ls.filter((m) => m.type === "assistant").flatMap((m) => m.message?.content ?? []).filter((x) => x.type === "tool_use");
  const cmds = tools.filter((t) => t.name === "Bash").map((t) => t.input.command ?? "");
  out[c] = { total: r?.total_cost_usd ?? 0, turns: r?.num_turns, sec: Math.round((r?.duration_ms ?? 0) / 1000), usage: r?.usage, models: Object.keys(r?.modelUsage ?? {}), checks: cmds.filter((x) => /compile\.ts --check/.test(x)).length, checkSh: cmds.filter((x) => /check\.sh/.test(x)).length, reads: tools.filter((t) => t.name === "Read").length, error: r?.is_error ?? !r };
}
for (const c of calls) if (out[c]) { const b = base[c] && out[base[c]] ? out[base[c]].total : 0; out[c].own = +(out[c].total - b).toFixed(4); out[c].ownIfNotCumulative = +out[c].total.toFixed(4); }
console.log(JSON.stringify(out, null, 1));
