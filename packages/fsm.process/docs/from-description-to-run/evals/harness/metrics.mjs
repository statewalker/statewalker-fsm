// metrics.mjs <home> <runId> -> JSON metrics of one Formalize run, from the engine's raw records.
import fs from "node:fs";
import path from "node:path";

const [home, run] = process.argv.slice(2);
const dir = path.join(home, "runs", run);
const files = [];
const walk = (d) => {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory() && e.name !== ".git" && e.name !== "shared") walk(p);
    else if (e.name.endsWith(".jsonl")) files.push(p);
  }
};
walk(dir);
const recs = [];
const seen = new Set();
for (const f of files) {
  const inst = f.match(/instances\/([^/]+)\//)?.[1] ?? "root";
  for (const l of fs.readFileSync(f, "utf8").split("\n")) {
    if (!l.trim()) continue;
    let r;
    try {
      r = JSON.parse(l);
    } catch {
      continue;
    }
    const k = r.stamp + r.type + (r.state ?? "") + inst;
    if (seen.has(k)) continue;
    seen.add(k);
    r.inst = r.instance ?? inst;
    recs.push(r);
  }
}
recs.sort((a, b) => (a.stamp < b.stamp ? -1 : 1));
const t = (s) =>
  !s
    ? NaN
    : Date.parse(
        s.slice(0, 4) +
          "-" +
          s.slice(4, 6) +
          "-" +
          s.slice(6, 11) +
          ":" +
          s.slice(11, 13) +
          ":" +
          s.slice(13, 15) +
          "." +
          s.slice(15, 18) +
          "Z",
      );
const proc = {};
for (const r of recs) if (r.type === "start" && r.process) proc[r.inst] = r.process;
const agents = recs.filter((r) => r.type === "agent");
const perStage = {};
let rework = 0;
const models = {};
let cost = 0;
const firstShow = {};
for (const r of recs)
  if (r.type === "show" && r.key === "agent-progress") {
    const k = r.inst + "|" + r.state + "|" + r.visit;
    firstShow[k] ??= r.stamp;
  }
for (const a of agents) {
  const k = (a.inst === "root" ? "Formalize" : (proc[a.inst] ?? a.inst)) + "/" + a.state;
  const st = (perStage[k] ??= {
    calls: 0,
    sec: 0,
    inTok: 0,
    outTok: 0,
    cacheRead: 0,
    cacheWrite: 0,
    costUsd: 0,
    models: {},
  });
  st.calls++;
  if ((a.visit ?? 1) > 1 || (a.call ?? 1) > 1) rework++;
  const from = firstShow[a.inst + "|" + a.state + "|" + a.visit];
  if (from) st.sec += Math.round((t(a.stamp) - t(from)) / 1000);
  const u = a.usage ?? {};
  st.inTok += u.inputTokens ?? 0;
  st.outTok += u.outputTokens ?? 0;
  st.cacheRead += u.cacheReadTokens ?? 0;
  st.cacheWrite += u.cacheWriteTokens ?? 0;
  st.costUsd = Math.round((st.costUsd + (u.costUsd ?? 0)) * 10000) / 10000;
  cost += u.costUsd ?? 0;
  const ms = Object.keys(u)
    .filter((x) => x.includes("/"))
    .map((x) => x.split("/")[0]);
  for (const m of ms.length ? [...new Set(ms)] : ["(not recorded)"]) {
    st.models[m] = (st.models[m] ?? 0) + (u[m + "/costUsd"] ?? 0);
    models[m] = (models[m] ?? 0) + (u[m + "/costUsd"] ?? 0);
  }
}
// waits on a person: request opened -> answered
const waits = [];
let open;
for (const r of recs) {
  if (r.type === "request" && r.inst === "root") {
    if (r.status === "open" || !open) open = r.stamp;
    else {
      waits.push(t(r.stamp) - t(open));
      open = undefined;
    }
  }
}
const steps = recs.filter((r) => r.type === "step" && r.inst === "root");
const end = recs.filter((r) => r.type === "end" && r.inst === "root").pop();
const visits = {};
for (const s of steps)
  for (const [k, v] of Object.entries(s.visits ?? {})) visits[k] = Math.max(visits[k] ?? 0, v);
const ts = recs.map((r) => t(r.stamp)).filter((x) => !Number.isNaN(x));
const wall = (Math.max(...ts) - Math.min(...ts)) / 1000;
let waitMs = 0;
const reqs = recs.filter((r) => r.type === "request" && r.inst === "root");
for (const q of reqs) {
  const ans = steps.find((s) => s.stamp > q.stamp && (s.from ?? []).includes("OwnerForm"));
  if (ans) waitMs += t(ans.stamp) - t(q.stamp);
}
const questions = reqs.map((q) =>
  Number((q.request?.message ?? "").match(/^(\d+) open/)?.[1] ?? 0),
);
console.log(
  JSON.stringify(
    {
      run,
      end: end?.event ?? end?.status,
      wallSec: Math.round(wall),
      personWaitSec: Math.round(waitMs / 1000),
      machineSec: Math.round(wall - waitMs / 1000),
      questionRounds: questions.length,
      questions,
      agentCalls: agents.length,
      reworkCalls: rework,
      children: Object.keys(proc).length - 1,
      costUsd: Math.round(cost * 100) / 100,
      models,
      rootVisits: visits,
      perStage,
      tokens: Object.values(perStage).reduce(
        (o, x) => ({
          in: o.in + x.inTok,
          out: o.out + x.outTok,
          cacheRead: o.cacheRead + x.cacheRead,
          cacheWrite: o.cacheWrite + x.cacheWrite,
        }),
        { in: 0, out: 0, cacheRead: 0, cacheWrite: 0 },
      ),
    },
    null,
    1,
  ),
);
