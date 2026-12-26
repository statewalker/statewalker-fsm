// node levels.mjs <home> <run>: F1's per-level measures. Level 0 is Fractal (the root), level n is Part<n>. For each:
// instances (parts refined, counting re-refinements), agent calls and cost by stage, restarts asked and revised, rounds;
// and the depth reached. Reads the engine's records (as metrics.mjs) and the root's out/logs/restarts.json.
import fs from "node:fs"; import path from "node:path";
const [home, run] = process.argv.slice(2); const dir = path.join(home, "runs", run);
const files = []; const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory() && e.name !== "shared") walk(p); else if (e.name.endsWith(".jsonl")) files.push(p); } }; walk(dir);
const proc = {}; const agents = []; const seen = new Set();
for (const f of files) { const inst = f.match(/instances\/([^/]+)\//)?.[1] ?? "root";
  for (const l of fs.readFileSync(f, "utf8").split("\n")) { if (!l.trim()) continue; let r; try { r = JSON.parse(l); } catch { continue; }
    const k = r.stamp + r.type + (r.state ?? "") + inst; if (seen.has(k)) continue; seen.add(k);
    if (r.type === "start" && r.process) proc[r.instance ?? inst] = r.process; if (r.type === "agent") agents.push({ ...r, inst: r.instance ?? inst }); } }
const level = (p) => (p === "Fractal" ? 0 : Number(/^Part(\d+)$/.exec(p ?? "")?.[1] ?? -1));
const out = {};
for (const [inst, p] of Object.entries(proc)) { const L = (out[level(p)] ??= { process: p, instances: 0, agentCalls: 0, costUsd: 0, byState: {}, restartsAsked: 0, revisions: 0 }); L.instances++; }
for (const a of agents) { const L = out[level(proc[a.inst])]; if (!L) continue; L.agentCalls++; const c = a.usage?.costUsd ?? 0; L.costUsd = Math.round((L.costUsd + c) * 1000) / 1000; L.byState[a.state] = (L.byState[a.state] ?? 0) + 1; }
let restarts = [];
try { restarts = JSON.parse(fs.readFileSync(path.join(dir, "instances", "root", "data", "out", "logs", "restarts.json"), "utf8")).restarts ?? []; } catch {}
for (const r of restarts) { const L = (out[Number(r.level)] ??= { instances: 0, agentCalls: 0, costUsd: 0, byState: {}, restartsAsked: 0, revisions: 0 }); if (r.revision) L.revisions++; else if (!r.escalated) L.restartsAsked++; }
const causes = restarts.filter((r) => !r.revision).map((r) => ({ level: r.level, owner: r.owner, askedBy: r.askedBy ?? r.owner, escalated: !!r.escalated, changes: (r.changes ?? []).map((c) => `${c.kind} ${c.name}`), why: r.why, outcome: r.outcome }));
const depth = Math.max(0, ...Object.keys(out).map(Number).filter((l) => (out[l].instances ?? 0) > 0));
console.log(JSON.stringify({ depthReached: depth, levels: out, restarts: causes }, null, 1));
