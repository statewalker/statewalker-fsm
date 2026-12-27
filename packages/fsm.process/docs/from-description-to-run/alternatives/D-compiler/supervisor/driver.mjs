#!/usr/bin/env node
// driver.mjs: prototype P5, a supervisor with one session per sub-process, over D's compiler and checks.
//   node driver.mjs run <tag> <scenario>            the run, with real agents (claude -p), recorded in <W>/.rec
//   node driver.mjs replay <recorded W> <new W>     P6: the same run with no agent: each call's recorded file
//                                                   changes and reply stand in for it; the code steps run again
// The driver is a small state machine. Every transition is an event in .rec/events.jsonl with the driver's cells
// (round, the parts' status, the escalated and re-spawned parts, the findings); every agent call is in
// .rec/calls.jsonl with the files it changed (their contents under .rec/calls/<seq>/) and its own cost.
// Env: SCRATCH, SUP_MODEL (opus), PART_MODEL (opus), EXPERT_MODEL (sonnet), BUDGET (USD for the run's agent calls).
import { spawn, spawnSync } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { appendFileSync, cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const DSRC = join(HERE, "..");
const REPO = join(DSRC, "../../../../../..");
const E = join(REPO, "packages/fsm.process/docs/from-description-to-run/evals");
const [mode, a1, a2] = process.argv.slice(2);
const SCRATCH = process.env.SCRATCH ?? "/tmp/claude-0/s/255556483265/scratchpad";
const BUDGET = +(process.env.BUDGET ?? 14);
const MODELS = { sup: process.env.SUP_MODEL ?? "opus", part: process.env.PART_MODEL ?? "opus", expert: process.env.EXPERT_MODEL ?? "sonnet" };

let W, R, tag, sc, recorded = [];
if (mode === "run") {
  tag = a1; sc = a2; W = join(SCRATCH, "p5", tag, sc);
  rmSync(W, { recursive: true, force: true }); mkdirSync(W, { recursive: true });
  cpSync(join(E, "scenarios", sc, "source.md"), join(W, "source.md"));
  // the agents get a copy of the D folder only (no evals/): compiler, writer guide, schema, example, supervisor
  cpSync(DSRC, join(W, "D"), { recursive: true, filter: (s) => !/node_modules/.test(s) });
} else if (mode === "replay") {
  const from = a1; W = a2;
  rmSync(W, { recursive: true, force: true }); mkdirSync(W, { recursive: true });
  cpSync(join(from, "source.md"), join(W, "source.md"));
  cpSync(join(from, "D"), join(W, "D"), { recursive: true });
  recorded = readFileSync(join(from, ".rec/calls.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l));
  const meta = JSON.parse(readFileSync(join(from, ".rec/meta.json"), "utf8")); tag = meta.tag; sc = meta.scenario;
  globalThis.FROM = from;
} else if (mode === "continue") {
  // continue <W> <State> <calls kept>: go on with a run from one of its states (after a fault of the tooling, fixed):
  // the events from <State> on and the calls past <calls kept> move to .rec/dropped/, the cells come back from the
  // last kept event, the sessions from the kept calls, and the chart runs on from <State> with real agents
  W = a1; globalThis.CONTINUE = { state: a2, keep: +process.argv[5] };
  const meta = JSON.parse(readFileSync(join(W, ".rec/meta.json"), "utf8")); tag = meta.tag; sc = meta.scenario;
} else { console.error("usage: driver.mjs run <tag> <scenario> | replay <recorded W> <new W> | continue <W> <State> <calls kept>"); process.exit(2); }
R = join(W, ".rec"); mkdirSync(join(R, "calls"), { recursive: true });
const D = join(W, "D"), SUP = join(W, "sup"), PARTS = join(W, "parts"), M = join(W, "merged");
for (const d of [SUP, PARTS, M]) mkdirSync(d, { recursive: true });
cpSync(join(W, "source.md"), join(SUP, "source.md"));
const env = { ...process.env, D_REPO: REPO, D_SKILL_SCRIPTS: join(REPO, ".claude/skills/fsm-process-from-description/scripts"), FSM_CLI: join(REPO, "packages/fsm.process/scripts/cli.mjs") };
if (mode !== "continue") writeFileSync(join(R, "meta.json"), JSON.stringify({ tag, scenario: sc, mode, models: MODELS, budget: BUDGET }, null, 1));

// ---- recording ----
const log = (s) => { appendFileSync(join(R, "driver.log"), `${new Date().toISOString().slice(11, 19)} ${s}\n`); console.log(s); };
const readJson = (f, d) => { try { return JSON.parse(readFileSync(f, "utf8")); } catch { return d; } };
function walk(dir, out = {}) {
  if (!existsSync(dir)) return out;
  for (const n of readdirSync(dir)) {
    const p = join(dir, n); const st = statSync(p);
    if (st.isDirectory()) { if (n !== "node_modules" && n !== ".rec") walk(p, out); }
    else out[relative(W, p)] = createHash("sha1").update(readFileSync(p)).digest("hex");
  }
  return out;
}
const cells = { round: 0, parts: {}, escalated: [], respawned: [], contractChanges: 0, questions: 0, ownerQuestions: 0, findings: 0, contractFaults: 0, end: null };
let seq = 0, spent = 0;
const sessionTotals = {};
function event(state, ev) { appendFileSync(join(R, "events.jsonl"), JSON.stringify({ n: ++seq, state, event: ev, calls: callN, cells: structuredClone(cells) }) + "\n"); log(`${state} -> ${ev}`); return ev; }

let callN = 0;
/** One agent call. scope: the folders it may change (its recorded changes are diffed there). */
async function agent(name, { cwd, prompt, model, session, resume, tools = "Read Write Edit Bash Glob Grep", timeout = 1500, scope }) {
  const n = ++callN;
  const dirs = scope ?? [cwd];
  if (mode === "replay") {
    // by the call's number, fixed before it starts (parallel calls are recorded in the order they finish)
    const rec = recorded.find((r) => r.n === n);
    if (!rec || rec.name !== name) throw new Error(`replay: call ${n} is ${rec?.name}, the driver asks for ${name}`);
    for (const f of rec.deleted) rmSync(join(W, f), { force: true });
    for (const f of rec.changed) { mkdirSync(dirname(join(W, f)), { recursive: true }); cpSync(join(FROM, ".rec/calls", String(n), "files", f), join(W, f)); }
    appendFileSync(join(R, "calls.jsonl"), JSON.stringify({ ...rec, replayed: true }) + "\n");
    return rec;
  }
  if (spent >= BUDGET) { log(`budget: ${name} skipped ($${spent.toFixed(2)} spent)`); const rec = { n, name, skipped: "budget", changed: [], deleted: [], cost: 0 }; appendFileSync(join(R, "calls.jsonl"), JSON.stringify(rec) + "\n"); return rec; }
  const before = Object.assign({}, ...dirs.map((d) => walk(d)));
  const args = ["-p", prompt, "--model", model, "--allowedTools", tools, "--permission-mode", "acceptEdits", "--output-format", "stream-json", "--verbose"];
  if (resume) args.push("--resume", resume); else args.push("--session-id", session);
  const t0 = Date.now(); log(`call ${n} ${name} (${model}${resume ? ", resumed" : ""})`);
  const jsonl = join(R, `${n}-${name}.jsonl`);
  const rc = await new Promise((res) => {
    const p = spawn("timeout", [String(timeout), "claude", ...args], { cwd, env: { ...env, D_LOG: join(R, `ops-${name}.log`) }, stdio: ["ignore", "pipe", "pipe"] });
    p.stdout.on("data", (b) => appendFileSync(jsonl, b)); p.stderr.on("data", (b) => appendFileSync(join(R, `${n}-${name}.err`), b));
    p.on("close", res);
  });
  const ms = Date.now() - t0;
  const lines = existsSync(jsonl) ? readFileSync(jsonl, "utf8").split("\n").filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean) : [];
  const res = lines.filter((m) => m.type === "result").pop();
  const init = lines.find((m) => m.type === "system" && m.subtype === "init");
  const sid = resume ?? session;
  const total = res?.total_cost_usd ?? sessionTotals[sid] ?? 0;
  const cost = Math.max(0, total - (sessionTotals[sid] ?? 0)); sessionTotals[sid] = total; spent += cost;
  const after = Object.assign({}, ...dirs.map((d) => walk(d)));
  const changed = Object.keys(after).filter((f) => after[f] !== before[f]).sort();
  const deleted = Object.keys(before).filter((f) => !(f in after)).sort();
  for (const f of changed) { const to = join(R, "calls", String(n), "files", f); mkdirSync(dirname(to), { recursive: true }); cpSync(join(W, f), to); }
  const rec = { n, name, model: init?.model ?? model, session: sid, resumed: !!resume, rc, ms, cost: Math.round(cost * 10000) / 10000, cumulative: total, turns: res?.num_turns, usage: res?.usage, result: res?.result ?? null, changed, deleted };
  appendFileSync(join(R, "calls.jsonl"), JSON.stringify(rec) + "\n");
  log(`call ${n} ${name}: rc=${rc} ${Math.round(ms / 1000)}s $${rec.cost} (spent $${spent.toFixed(2)}); changed ${changed.length}`);
  return rec;
}
const render = (f, vars) => Object.entries(vars).reduce((s, [k, v]) => s.split(`{{${k}}}`).join(v), readFileSync(join(D, "supervisor/prompts", f), "utf8"));
const sh = (cmd, cwd = W) => spawnSync("bash", ["-c", cmd], { cwd, env, encoding: "utf8", maxBuffer: 1 << 26 });
const ids = { sup: mode === "replay" ? "replayed" : randomUUID(), parts: {} };

async function expert(name, questionsFile, outFile) {
  const x = join(W, ".x", name); mkdirSync(x, { recursive: true });
  cpSync(join(W, "source.md"), join(x, "source.md")); cpSync(questionsFile, join(x, "questions.json"));
  const prompt = readFileSync(join(E, "harness/expert-prompt.md"), "utf8").replace("{{SOURCE}}", join(x, "source.md")).replace("{{QUESTIONS}}", join(x, "questions.json")).replace("{{OUT}}", join(x, "answers.json"));
  await agent(name, { cwd: x, prompt, model: MODELS.expert, session: randomUUID(), tools: "Read Write", timeout: 600 });
  if (existsSync(join(x, "answers.json"))) cpSync(join(x, "answers.json"), outFile);
}
function partStatus(p) {
  const d = join(PARTS, p);
  return existsSync(join(d, "escalation.json")) ? "escalated" : existsSync(join(d, "part.json")) ? "done" : "failed";
}
function syncPart(p) {
  const d = join(PARTS, p); mkdirSync(d, { recursive: true });
  const { contracts } = readJson(join(SUP, "contracts.json"), { contracts: [] });
  writeFileSync(join(d, "contract.json"), JSON.stringify(contracts.find((c) => c.process === p), null, 1));
  for (const f of ["contracts.json", "top.json", "context.md", "source.md"]) if (existsSync(join(SUP, f))) cpSync(join(SUP, f), join(d, f));
}
const contractNames = () => (readJson(join(SUP, "contracts.json"), { contracts: [] }).contracts ?? []).map((c) => c.process);
const supScope = [SUP, M];

// ---- the chart ----
async function main() {
  let state = "Supervise";
  if (mode === "continue") {
    const { state: from, keep } = globalThis.CONTINUE;
    const evs = readFileSync(join(R, "events.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l));
    const cut = evs.findIndex((e) => e.state === from);
    const calls = readFileSync(join(R, "calls.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l));
    const dropDir = join(R, "dropped", String(Date.now())); mkdirSync(dropDir, { recursive: true });
    writeFileSync(join(dropDir, "events.jsonl"), evs.slice(cut).map((e) => JSON.stringify(e)).join("\n") + "\n");
    writeFileSync(join(dropDir, "calls.jsonl"), calls.slice(keep).map((e) => JSON.stringify(e)).join("\n") + "\n");
    for (const c of calls.slice(keep)) if (existsSync(join(R, "calls", String(c.n)))) cpSync(join(R, "calls", String(c.n)), join(dropDir, "calls", String(c.n)), { recursive: true }), rmSync(join(R, "calls", String(c.n)), { recursive: true });
    for (const f of ["final-check.txt", "merge-check.txt", "cost.json"]) if (existsSync(join(R, f))) cpSync(join(R, f), join(dropDir, f)), rmSync(join(R, f));
    writeFileSync(join(R, "events.jsonl"), evs.slice(0, cut).map((e) => JSON.stringify(e)).join("\n") + "\n");
    writeFileSync(join(R, "calls.jsonl"), calls.slice(0, keep).map((e) => JSON.stringify(e)).join("\n") + "\n");
    Object.assign(cells, evs[cut - 1].cells); seq = cut; callN = keep;
    for (const c of calls.slice(0, keep)) { spent += c.cost ?? 0; if (c.session) sessionTotals[c.session] = c.cumulative; }
    ids.sup = calls.find((c) => c.name === "supervise").session;
    for (const c of calls.slice(0, keep)) if (/^part-/.test(c.name)) ids.parts[c.name.slice(5)] = c.session;
    log(`continue from ${from}: ${cut} events and ${keep} calls kept ($${spent.toFixed(2)})`);
    state = from;
  }
  while (state) {
    if (state === "Supervise") {
      await agent("supervise", { cwd: SUP, prompt: render("supervise.md", { D }), model: MODELS.sup, session: ids.sup, scope: supScope });
      cells.questions = (readJson(join(SUP, "questions.json"), { questions: [] }).questions ?? []).length;
      const ok = existsSync(join(SUP, "top.json")) && existsSync(join(SUP, "contracts.json"));
      state = event("Supervise", ok ? "modelled" : "failed") === "modelled" ? "Ask" : "Final";
    } else if (state === "Ask") {
      if (!cells.questions) { event("Ask", "noQuestions"); state = "Parts"; continue; }
      await expert("expert", join(SUP, "questions.json"), join(SUP, "answers.json"));
      event("Ask", "answered"); state = "Settle";
    } else if (state === "Settle") {
      await agent("settle", { cwd: SUP, prompt: render("settle.md", { D }), model: MODELS.sup, resume: ids.sup, timeout: 900, scope: supScope });
      event("Settle", "settled"); state = "Parts";
    } else if (state === "Parts") {
      const names = contractNames();
      for (const p of names) { syncPart(p); ids.parts[p] = mode === "replay" ? "replayed" : randomUUID(); }
      // in parallel; the calls' numbers are fixed in contract order so a replay finds them
      const base = callN; callN += names.length;
      await Promise.all(names.map((p, i) => { const keep = callN; callN = base + i; const pr = agent(`part-${p}`, { cwd: join(PARTS, p), prompt: render("part.md", { D, PROCESS: p }), model: MODELS.part, session: ids.parts[p] }); callN = keep; return pr; }));
      for (const p of names) cells.parts[p] = partStatus(p);
      cells.escalated = names.filter((p) => cells.parts[p] === "escalated");
      state = event("Parts", cells.escalated.length ? "escalated" : "allDone") === "escalated" ? "Resolve" : "Merge";
    } else if (state === "Resolve") {
      cells.round++;
      const esc = Object.fromEntries(cells.escalated.map((p) => [p, readJson(join(PARTS, p, "escalation.json"), {})]));
      writeFileSync(join(SUP, "escalations.json"), JSON.stringify(esc, null, 1));
      rmSync(join(SUP, "resolutions.json"), { force: true });
      const contractsBefore = readFileSync(join(SUP, "contracts.json"), "utf8");
      await agent(`resolve-${cells.round}`, { cwd: SUP, prompt: render("resolve.md", { D, ROUND: String(cells.round) }), model: MODELS.sup, resume: ids.sup, timeout: 900, scope: supScope });
      let r = readJson(join(SUP, "resolutions.json"), { answers: [], ownerQuestions: [], respawn: [] });
      if (r.ownerQuestions?.length) {
        cells.ownerQuestions += r.ownerQuestions.length;
        writeFileSync(join(SUP, "owner-questions.json"), JSON.stringify({ questions: r.ownerQuestions }, null, 1));
        await expert(`expert-${cells.round}`, join(SUP, "owner-questions.json"), join(SUP, "owner-answers.json"));
        await agent(`resolve-owner-${cells.round}`, { cwd: SUP, prompt: render("resolve-owner.md", { D }), model: MODELS.sup, resume: ids.sup, timeout: 900, scope: supScope });
        r = readJson(join(SUP, "resolutions.json"), r);
      }
      cpSync(join(SUP, "resolutions.json"), join(R, `resolutions-${cells.round}.json`), { force: true });
      const changedContracts = readFileSync(join(SUP, "contracts.json"), "utf8") !== contractsBefore;
      cells.contractChanges += (r.contractChanges ?? []).length || (changedContracts ? 1 : 0);
      cells.respawned = [...new Set([...(r.respawn ?? []), ...cells.escalated])].filter((p) => contractNames().includes(p));
      event("Resolve", "resolved"); state = "Respawn";
    } else if (state === "Respawn") {
      const names = cells.respawned;
      for (const p of names) { syncPart(p); cpSync(join(SUP, "resolutions.json"), join(PARTS, p, "resolutions.json")); }
      const LAST = cells.round >= 2 ? "This is the last round: escalate no more; take the nearest reading and record it in `assumptions`." : "";
      const base = callN; callN += names.length;
      await Promise.all(names.map((p, i) => { const keep = callN; callN = base + i; const pr = agent(`respawn-${cells.round}-${p}`, { cwd: join(PARTS, p), prompt: render("respawn.md", { D, LAST }), model: MODELS.part, resume: ids.parts[p], timeout: 1200 }); callN = keep; return pr; }));
      for (const p of names) cells.parts[p] = partStatus(p);
      cells.escalated = contractNames().filter((p) => cells.parts[p] === "escalated");
      const ev = event("Respawn", cells.escalated.length ? (cells.round < 2 ? "escalated" : "roundsSpent") : "allDone");
      state = ev === "escalated" ? "Resolve" : "Merge";
    } else if (state === "Merge") {
      const mg = sh(`node ${D}/supervisor/merge.mjs --top ${SUP}/top.json --contracts ${SUP}/contracts.json --parts ${PARTS} --out ${M}/model.json`);
      cpSync(join(W, "source.md"), join(M, "source.md"));
      const faults = mg.stdout.trim().split("\n").filter(Boolean);
      cells.contractFaults = faults.length;
      const ck = sh(`${D}/check.sh model.json . source.md`, M);
      writeFileSync(join(R, "merge-check.txt"), mg.stdout + mg.stderr + "\n---\n" + ck.stdout + ck.stderr);
      const lines = [...faults, ...(ck.stdout + ck.stderr).split("\n")].filter((l) => l.trim() && !/^(PASS|check: |\s{3,})/.test(l)).map((l) => l.slice(0, 300));
      writeFileSync(join(M, "findings.txt"), lines.join("\n") + "\n");
      cells.findings = /check: ok/.test(ck.stdout) && !faults.length ? 0 : lines.length;
      state = event("Merge", cells.findings ? "findings" : "clean") === "findings" ? "Fix" : "Final";
    } else if (state === "Fix") {
      const F = readFileSync(join(M, "findings.txt"), "utf8").trim().split("\n").map((l) => `- ${l}`).join("\n");
      await agent("fix", { cwd: SUP, prompt: render("fix.md", { D, M, FINDINGS: F }), model: MODELS.sup, resume: ids.sup, timeout: 1800, scope: supScope });
      event("Fix", "fixed"); state = "Final";
    } else if (state === "Final") {
      const ck = existsSync(join(M, "model.json")) ? sh(`${D}/check.sh model.json . source.md`, M) : { stdout: "no model\n", stderr: "" };
      writeFileSync(join(R, "final-check.txt"), ck.stdout + ck.stderr);
      cells.end = /check: ok/.test(ck.stdout) ? "verified" : "unverified";
      event("Final", cells.end); state = null;
    }
  }
  writeFileSync(join(R, "cost.json"), JSON.stringify({ spent: Math.round(spent * 10000) / 10000, sessions: sessionTotals }, null, 1));
}
await main();
