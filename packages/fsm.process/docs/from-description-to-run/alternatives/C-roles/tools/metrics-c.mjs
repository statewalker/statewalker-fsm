// metrics-c.mjs <home> <run> <run folder>: metrics.json of one alternative-C run (or any library run through
// role-agent.mjs): wall time from the engine's records, the expert's waits from driver.log, and per agent call
// (roles/calls.jsonl): seconds, cost, tokens, models, tool counts, resumed or not; grouped per stage.
import fs from "node:fs"; import path from "node:path";
const [home, run, W] = process.argv.slice(2);
const dir = path.join(home, "runs", run);
const files = [];
const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory() && e.name !== ".git" && e.name !== "files" && e.name !== "shared") walk(p); else if (e.name.endsWith(".jsonl")) files.push(p); } };
if (fs.existsSync(dir)) walk(dir);
const stamps = []; let end;
for (const f of files) for (const l of fs.readFileSync(f, "utf8").split("\n")) { if (!l.trim()) continue; let r; try { r = JSON.parse(l); } catch { continue; } if (r.stamp) stamps.push(r.stamp); if (r.type === "end" && (r.instance ?? "root") === "root") end = r.event ?? r.status; }
const t = (s) => Date.parse(s.slice(0, 4) + "-" + s.slice(4, 6) + "-" + s.slice(6, 11) + ":" + s.slice(11, 13) + ":" + s.slice(13, 15) + "." + s.slice(15, 18) + "Z");
const ts = stamps.map(t).filter((x) => !Number.isNaN(x));
const wall = ts.length ? (Math.max(...ts) - Math.min(...ts)) / 1000 : 0;
// the expert's waits: "expert round" → "answer" in driver.log
let wait = 0, st;
const dl = path.join(W, "driver.log");
const hms = (s) => { const [h, m, x] = s.split(":").map(Number); return h * 3600 + m * 60 + x; };
if (fs.existsSync(dl)) for (const l of fs.readFileSync(dl, "utf8").split("\n")) { const [ts, ...rest] = l.split(" "); const msg = rest.join(" "); if (msg.startsWith("expert round")) st = hms(ts); else if (msg.startsWith("answer") && st !== undefined) { wait += (hms(ts) - st + 86400) % 86400; st = undefined; } }
const endLine = fs.existsSync(dl) ? fs.readFileSync(dl, "utf8").match(/ended \((\w+)\)/) : null;
if (endLine) end = endLine[1];
const callsFile = path.join(W, "roles", "calls.jsonl");
const calls = fs.existsSync(callsFile) ? fs.readFileSync(callsFile, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)) : [];
// claude -p reports total_cost_usd and modelUsage cumulative over a resumed session: a call's own cost is the
// difference from the session's previous call (its usage tokens are the call's own already)
const lastBySession = {};
for (const c of calls) {
  if (!c.sessionId) continue;
  const prev = lastBySession[c.sessionId];
  lastBySession[c.sessionId] = { cost: c.costUsd ?? 0, models: { ...(c.models ?? {}) } };
  if (c.resumed && prev) {
    c.cumulativeCostUsd = c.costUsd;
    c.costUsd = Math.max(0, (c.costUsd ?? 0) - prev.cost);
    c.models = Object.fromEntries(Object.entries(c.models ?? {}).map(([m, v]) => [m, Math.max(0, v - (prev.models[m] ?? 0))]));
  }
}
const perStage = {}; const models = {}; let cost = 0; const tokens = { in: 0, out: 0, cacheRead: 0, cacheWrite: 0 };
const perRole = {};
for (const c of calls) {
  const k = c.state.replace(/^[^/]+\//, "");
  const s = (perStage[k] ??= { calls: 0, sec: 0, costUsd: 0, models: {}, resumed: 0, turns: 0, tools: {}, tokens: { in: 0, out: 0, cacheRead: 0, cacheWrite: 0 } });
  s.calls++; s.sec += c.sec; s.costUsd = Math.round((s.costUsd + (c.costUsd ?? 0)) * 10000) / 10000; s.turns += c.turns ?? 0; if (c.resumed) s.resumed++;
  for (const [m, v] of Object.entries(c.models ?? {})) { s.models[m] = Math.round(((s.models[m] ?? 0) + v) * 10000) / 10000; models[m] = Math.round(((models[m] ?? 0) + v) * 10000) / 10000; }
  for (const [n, v] of Object.entries(c.tools ?? {})) s.tools[n] = (s.tools[n] ?? 0) + v;
  for (const x of Object.keys(tokens)) { s.tokens[x] += c.tokens?.[x] ?? 0; tokens[x] += c.tokens?.[x] ?? 0; }
  cost += c.costUsd ?? 0;
  if (c.role) { const r = (perRole[c.role] ??= { calls: 0, resumed: 0, Bash: 0, Read: 0, sec: 0, costUsd: 0 }); r.calls++; if (c.resumed) r.resumed++; r.Bash += c.tools?.Bash ?? 0; r.Read += c.tools?.Read ?? 0; r.sec += c.sec; r.costUsd = Math.round((r.costUsd + (c.costUsd ?? 0)) * 10000) / 10000; }
}
const rework = Object.values(perStage).reduce((n, s) => n + Math.max(0, s.calls - 1), 0);
console.log(JSON.stringify({ run, end, cpus: (await import("node:os")).cpus().length, wallSec: Math.round(wall), expertWaitSec: wait, machineSec: Math.round(wall - wait),
  agentCalls: calls.length, reworkCalls: rework, costUsd: Math.round(cost * 100) / 100, tokens, models, perRole, perStage,
  calls: calls.map((c) => ({ seq: c.seq, state: c.state, role: c.role, resumed: c.resumed, sec: c.sec, costUsd: c.costUsd, turns: c.turns, Bash: c.tools?.Bash ?? 0, Read: c.tools?.Read ?? 0, exit: c.exit })) }, null, 1));
