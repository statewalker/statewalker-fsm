// metrics.mjs <work>: metrics.json for one F2 session (after alternative A's driver/metrics.mjs), from logs/session.jsonl (claude -p stream-json), the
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
let contractDiffs = 0;
const subAgents = [];
const subTools = {};
for (const e of sess)
  if (e.type === "assistant")
    for (const c of e.message?.content ?? [])
      if (c.type === "tool_use") {
        const sub = !!e.parent_tool_use_id;
        const t = sub ? subTools : tools;
        t[c.name] = (t[c.name] ?? 0) + 1;
        if (!sub && (c.name === "Agent" || c.name === "Task")) subAgents.push(String(c.input?.description ?? ""));
        const cmd = String(c.input?.command ?? "");
        if (/check\.sh/.test(cmd)) checkRuns++;
        else if (/contract\.mjs\s+diff/.test(cmd)) contractDiffs++;
        else if (/\bvalidate\b/.test(cmd) && /cli\.mjs|\$FSM/.test(cmd)) validateRuns++;
      }
// restarts: the rows of CONTRACTS.md's change log
let changeRows = 0;
const rounds = new Set();
const restartOwners = [];
const cm = path.join(work, "CONTRACTS.md");
if (fs.existsSync(cm)) {
  const t = fs.readFileSync(cm, "utf8");
  const log = t.split(/^##\s+Change log/im)[1] ?? "";
  for (const l of log.split("\n")) {
    if (/^##\s/.test(l)) break;
    const cells = l.split("|").map((x) => x.trim());
    if (cells.length > 4 && /^\d+$/.test(cells[1]) && /[A-Za-z]/.test(cells[2]) && !/^none/i.test(cells[3])) { changeRows++; rounds.add(cells[1]); restartOwners.push(cells[cells.length - 2]); }
  }
}
const restarts = rounds.size;
let maxDepth = 0;
const cj = path.join(work, "contracts.json");
if (fs.existsSync(cj)) for (const c of Object.values(JSON.parse(fs.readFileSync(cj, "utf8")).parts ?? {})) maxDepth = Math.max(maxDepth, c.depth ?? 0);
for (const f of fs.existsSync(logs) ? fs.readdirSync(logs) : [])
  if (/^owner-.*\.stream\.jsonl$/.test(f)) for (const r of lines(path.join(logs, f)).filter((e) => e.type === "result")) addResult(perStage.owner, r);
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
const wall = Number(fs.existsSync(wallFile) ? fs.readFileSync(wallFile, "utf8") : perStage.session.sec);
const round = (x) => Math.round(x * 100) / 100;
for (const s of Object.values(perStage)) s.costUsd = round(s.costUsd);
const tok = (k) => Object.values(perStage).reduce((a, s) => a + s.tokens[k], 0);
const m = {
  wallSec: wall,
  ownerWaitSec: ownerWait,
  machineSec: wall - ownerWait,
  agentCalls: perStage.session.calls + perStage.owner.calls + subAgents.length,
  subAgents: subAgents.length,
  subAgentTasks: subAgents,
  subAgentToolCalls: subTools,
  contractDiffs,
  restarts,
  contractChanges: changeRows,
  restartOwners,
  maxDepth,
  reworkCalls: 0,
  checkRuns,
  validateRuns,
  sessionTurns: results.reduce((a, r) => a + (r.num_turns ?? 0), 0),
  toolCalls: tools,
  costUsd: round(Object.values(perStage).reduce((a, s) => a + s.costUsd, 0)),
  tokens: { in: tok("in"), out: tok("out"), cacheRead: tok("cacheRead"), cacheWrite: tok("cacheWrite") },
  end: results.at(-1)?.subtype ?? "no result (killed or timed out)",
  note: "One F2 session with its sub-agents (their cost is in the session's result); reworkCalls is 0 by construction (restarts count contract changes); checkRuns and validateRuns count the session's own commands. realAgent is the claude adapter inside check.sh's real path.",
  perStage,
};
fs.writeFileSync(path.join(logs, "metrics.json"), `${JSON.stringify(m, null, 1)}\n`);
console.log(JSON.stringify({ machineSec: m.machineSec, costUsd: m.costUsd, checkRuns, validateRuns, contractDiffs, restarts, subAgents: subAgents.length, maxDepth, end: m.end }));
