// metrics.mjs <work>: metrics.json for one skill session, from logs/session.jsonl (claude -p stream-json), the
// owner calls (logs/owner-*.stream.jsonl, logs/owner.log) and the real-agent runs' job records (.home/real-*).
import fs from "node:fs";
import path from "node:path";

const work = process.argv[2];
const lines = (f) =>
  fs.existsSync(f)
    ? fs.readFileSync(f, "utf8").split("\n").filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return undefined; } }).filter(Boolean)
    : [];
const stage = () => ({ calls: 0, sec: 0, costUsd: 0, tokens: { in: 0, out: 0, cacheRead: 0, cacheWrite: 0 }, models: {} });
const addResult = (st, r) => {
  st.calls++;
  st.sec += Math.round((r.duration_ms ?? 0) / 1000);
  st.costUsd += r.total_cost_usd ?? 0;
  const u = r.usage ?? {};
  st.tokens.in += u.input_tokens ?? 0;
  st.tokens.out += u.output_tokens ?? 0;
  st.tokens.cacheRead += u.cache_read_input_tokens ?? 0;
  st.tokens.cacheWrite += u.cache_creation_input_tokens ?? 0;
  for (const [m, v] of Object.entries(r.modelUsage ?? {})) st.models[m] = Math.round(((st.models[m] ?? 0) + (v.costUSD ?? 0)) * 10000) / 10000;
};
const perStage = { session: stage(), owner: stage(), realAgent: stage() };
const logs = path.join(work, "logs");
const sess = lines(path.join(logs, "session.jsonl"));
const results = sess.filter((e) => e.type === "result");
for (const r of results) addResult(perStage.session, r);
// a session's result events (one per turn: a background task's wake-up starts another) carry the session's running
// total_cost_usd, but per-turn duration and tokens: the cost is the last total, not their sum (A3 s3)
if (results.length) {
  perStage.session.costUsd = Math.max(...results.map((r) => r.total_cost_usd ?? 0));
  const last = results.reduce((a, r) => ((r.total_cost_usd ?? 0) >= (a.total_cost_usd ?? 0) ? r : a));
  perStage.session.models = Object.fromEntries(Object.entries(last.modelUsage ?? {}).map(([m, v]) => [m, Math.round((v.costUSD ?? 0) * 10000) / 10000]));
  perStage.session.turns = results.length;
}
// a session killed before its result: its cost is unknown, its tokens summed from the assistant messages
if (!results.length) {
  const seen = new Set();
  for (const e of sess)
    if (e.type === "assistant" && e.message?.usage && !seen.has(e.message.id)) {
      seen.add(e.message.id);
      const u = e.message.usage;
      perStage.session.tokens.out += u.output_tokens ?? 0;
      perStage.session.tokens.cacheRead += u.cache_read_input_tokens ?? 0;
      perStage.session.tokens.cacheWrite += u.cache_creation_input_tokens ?? 0;
    }
}
const tools = {};
let checkRuns = 0;
let validateRuns = 0;
for (const e of sess)
  if (e.type === "assistant")
    for (const c of e.message?.content ?? [])
      if (c.type === "tool_use") {
        tools[c.name] = (tools[c.name] ?? 0) + 1;
        const cmd = String(c.input?.command ?? "");
        if (/check\.sh/.test(cmd)) checkRuns++;
        else if (/\bvalidate\b/.test(cmd) && /cli\.mjs|\$FSM/.test(cmd)) validateRuns++;
      }
for (const f of fs.existsSync(logs) ? fs.readdirSync(logs) : [])
  if (/^owner-.*\.stream\.jsonl$/.test(f)) { const rs = lines(path.join(logs, f)).filter((e) => e.type === "result"); for (const r of rs) addResult(perStage.owner, r); if (rs.length > 1) perStage.owner.costUsd += Math.max(...rs.map((r) => r.total_cost_usd ?? 0)) - rs.reduce((a, r) => a + (r.total_cost_usd ?? 0), 0); }
let ownerWait = 0;
const ol = path.join(logs, "owner.log");
if (fs.existsSync(ol)) for (const m of fs.readFileSync(ol, "utf8").matchAll(/in (\d+) s/g)) ownerWait += Number(m[1]);
// real-agent runs: the claude adapter's usage in the engine's records
const home = path.join(work, ".home");
const realWalk = (p) => {
  for (const e of fs.readdirSync(p, { withFileTypes: true })) {
    const q = path.join(p, e.name);
    if (e.isDirectory() && e.name !== ".git") realWalk(q);
    else if (e.name.endsWith(".jsonl"))
      for (const r of lines(q))
        if (r.type === "agent" && r.usage) {
          perStage.realAgent.calls++;
          perStage.realAgent.costUsd += r.usage.costUsd ?? 0;
          perStage.realAgent.tokens.in += r.usage.inputTokens ?? 0;
          perStage.realAgent.tokens.out += r.usage.outputTokens ?? 0;
          perStage.realAgent.tokens.cacheRead += r.usage.cacheReadTokens ?? 0;
          perStage.realAgent.tokens.cacheWrite += r.usage.cacheWriteTokens ?? 0;
        }
  }
};
for (const d of fs.existsSync(home) ? fs.readdirSync(home).filter((x) => x.startsWith("real-")) : []) realWalk(path.join(home, d));
const wallFile = path.join(logs, "wall-sec.txt");
const driverWall = Number(fs.existsSync(wallFile) ? fs.readFileSync(wallFile, "utf8") : perStage.session.sec);
// the session's own duration when it ended with a result: a background command it left running can hold the process
// open after its answer (A1 s8: about 5 min); the driver's wall time is kept beside it
const wall = results.length ? Math.min(driverWall, perStage.session.sec) : driverWall;
const round = (x) => Math.round(x * 100) / 100;
for (const s of Object.values(perStage)) s.costUsd = round(s.costUsd);
const tok = (k) => Object.values(perStage).reduce((a, s) => a + s.tokens[k], 0);
const m = {
  wallSec: wall,
  driverWallSec: driverWall,
  ownerWaitSec: ownerWait,
  machineSec: wall - ownerWait,
  agentCalls: 1 + perStage.owner.calls, // one session (its result events are its turns) plus the owner calls
  sessionResults: perStage.session.calls,
  reworkCalls: 0,
  checkRuns,
  validateRuns,
  sessionTurns: results.reduce((a, r) => a + (r.num_turns ?? 0), 0),
  toolCalls: tools,
  costUsd: round(Object.values(perStage).reduce((a, s) => a + s.costUsd, 0)),
  tokens: { in: tok("in"), out: tok("out"), cacheRead: tok("cacheRead"), cacheWrite: tok("cacheWrite") },
  end: results.at(-1)?.subtype ?? "no result (killed or timed out)",
  note: "One skill session: reworkCalls is 0 by construction; checkRuns and validateRuns count the session's own commands. realAgent is the claude adapter inside check.sh's real path.",
  perStage,
};
fs.writeFileSync(path.join(logs, "metrics.json"), `${JSON.stringify(m, null, 1)}\n`);
console.log(JSON.stringify({ machineSec: m.machineSec, costUsd: m.costUsd, checkRuns, validateRuns, end: m.end }));
