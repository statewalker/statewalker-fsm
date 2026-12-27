#!/usr/bin/env node
// stage.mjs <W>: stage a supervisor run into evals/runs/<tag>/<scenario>/ (the library, the merged model, LOG.md,
// logs/metrics.json, and logs/p5/: the driver's events and calls, the supervisor's files, the parts, transcripts).
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const W = process.argv[2]; const R = join(W, ".rec"), M = join(W, "merged"), SUP = join(W, "sup");
const meta = JSON.parse(readFileSync(join(R, "meta.json"), "utf8"));
const E = join(dirname(fileURLToPath(import.meta.url)), "../../../evals");
const out = join(E, "runs", meta.tag, meta.scenario);
rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
for (const f of ["MAPPING.md", "RESULT.md", "model.json", "source.md", "findings.txt"]) if (existsSync(join(M, f))) cpSync(join(M, f), join(out, f));
for (const f of ["questions.json", "answers.json"]) if (existsSync(join(SUP, f))) cpSync(join(SUP, f), join(out, f));
for (const d of ["processes", "paths", "fixtures", "logs"]) if (existsSync(join(M, d))) cpSync(join(M, d), join(out, d), { recursive: true });
const P = join(out, "logs/p5"); mkdirSync(P, { recursive: true });
for (const f of readdirSync(R)) if (f !== "calls" && (!/\.jsonl$|\.err$/.test(f) || f === "events.jsonl" || f === "calls.jsonl")) cpSync(join(R, f), join(P, f), { recursive: true });
mkdirSync(join(P, "sup"), { recursive: true });
for (const f of readdirSync(SUP)) if (/\.(json|md)$/.test(f) && f !== "stubbed.json" && f !== "source.md") cpSync(join(SUP, f), join(P, "sup", f));
for (const p of readdirSync(join(W, "parts"), { withFileTypes: true }).filter((d) => d.isDirectory())) {
  mkdirSync(join(P, "parts", p.name), { recursive: true });
  for (const f of ["part.json", "escalation.json", "contract.json", "resolutions.json"]) if (existsSync(join(W, "parts", p.name, f))) cpSync(join(W, "parts", p.name, f), join(P, "parts", p.name, f));
}
// the escalations as written (a re-spawned part deletes its escalation.json): from the recorded calls
const calls = readFileSync(join(R, "calls.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l));
for (const c of calls) for (const f of c.changed ?? []) if (/escalation\.json$/.test(f)) { const to = join(P, "escalations", `${c.n}-${c.name}.json`); mkdirSync(dirname(to), { recursive: true }); cpSync(join(R, "calls", String(c.n), "files", f), to); }
// transcripts
mkdirSync(join(P, "transcripts"), { recursive: true });
for (const f of readdirSync(R).filter((f) => /\.jsonl$/.test(f) && /^\d/.test(f))) {
  const ls = readFileSync(join(R, f), "utf8").split("\n").filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
  const t = [];
  for (const m of ls) {
    if (m.type === "assistant") for (const c of m.message?.content ?? []) { if (c.type === "text") t.push("ASSISTANT: " + c.text); if (c.type === "tool_use") t.push("TOOL " + c.name + ": " + JSON.stringify(c.input).slice(0, 400)); }
    if (m.type === "user") for (const c of m.message?.content ?? []) if (c.type === "tool_result") t.push("RESULT: " + String(typeof c.content === "string" ? c.content : JSON.stringify(c.content)).slice(0, 600));
    if (m.type === "result") t.push("END: " + JSON.stringify({ cost: m.total_cost_usd, turns: m.num_turns, ms: m.duration_ms }));
  }
  writeFileSync(join(P, "transcripts", f.replace(/\.jsonl$/, ".txt")), t.join("\n") + "\n");
}
// metrics
const events = readFileSync(join(R, "events.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l));
const last = events.at(-1).cells;
const dl = readFileSync(join(R, "driver.log"), "utf8").trim().split("\n");
const sec = (l) => { const [h, m, s] = l.slice(0, 8).split(":").map(Number); return h * 3600 + m * 60 + s; };
let wall = sec(dl.at(-1)) - sec(dl[0]); if (wall < 0) wall += 86400;
const real = calls.filter((c) => !c.skipped);
const expertSec = Math.round(real.filter((c) => /^expert/.test(c.name)).reduce((s, c) => s + c.ms, 0) / 1000);
const ops = readdirSync(R).filter((f) => /^ops-/.test(f)).flatMap((f) => readFileSync(join(R, f), "utf8").trim().split("\n").filter(Boolean).map((l) => `${f.slice(4, -4)} ${l}`));
const by = (re) => ops.filter((l) => re.test(l));
const escFile = (c) => c.changed.find((f) => /escalation\.json$/.test(f));
const escalations = calls.filter((c) => (c.changed ?? []).some((f) => /escalation\.json$/.test(f))).map((c) => { const e = JSON.parse(readFileSync(join(R, "calls", String(c.n), "files", escFile(c)), "utf8")); return { call: c.name, questions: (e.questions ?? []).length }; });
const metrics = {
  tag: meta.tag, scenario: meta.scenario, models: meta.models, end: last.end, wallSec: wall, expertSec, machineSec: wall - expertSec,
  agentSec: Math.round(real.reduce((s, c) => s + c.ms, 0) / 1000), agentCalls: real.length, costUsd: Math.round(real.reduce((s, c) => s + c.cost, 0) * 100) / 100,
  parts: Object.keys(last.parts), escalations, escalationQuestions: escalations.reduce((s, e) => s + e.questions, 0), rounds: last.round,
  contractChanges: last.contractChanges, ownerQuestions: { first: last.questions, escalated: last.ownerQuestions }, mergeFindings: last.findings, contractFaults: last.contractFaults,
  compileChecks: by(/compile --check/).length, checkRuns: by(/check\.sh/).length,
  calls: real.map((c) => ({ n: c.n, name: c.name, model: c.model, sec: Math.round(c.ms / 1000), cost: c.cost, turns: c.turns, rc: c.rc })),
};
mkdirSync(join(out, "logs"), { recursive: true });
writeFileSync(join(out, "logs/metrics.json"), JSON.stringify(metrics, null, 1) + "\n");
const L = [`# LOG: P5 (a supervisor over D's compiler), ${meta.tag}, ${meta.scenario}`, "",
  "Made by `alternatives/D-compiler/supervisor/driver.mjs`, not a skill session: a supervisor session (one session, resumed) writes the top model and a contract per child process; one part session per contract writes that child, at the same time, and escalates what its contract lacks; the supervisor answers (from its context or through the expert); code merges the parts, compiles with D's compiler and runs D's `check.sh`; the supervisor fixes the merged model once. Per-call costs are the call's own (a resumed session's cumulative total less the previous call's).", "",
  "| # | call | model | sec | cost | turns | exit |", "| --- | --- | --- | --- | --- | --- | --- |",
  ...metrics.calls.map((c) => `| ${c.n} | ${c.name} | ${c.model} | ${c.sec} | $${c.cost} | ${c.turns ?? "-"} | ${c.rc} |`), "",
  `- wall time: ${wall} s; expert waits: ${expertSec} s; machine time: ${wall - expertSec} s (${Math.round((wall - expertSec) / 6) / 10} min); agent time summed over calls (parts in parallel): ${metrics.agentSec} s`,
  `- agent calls: ${metrics.agentCalls}; cost: $${metrics.costUsd}`,
  `- parts: ${metrics.parts.join(", ")}; escalations: ${escalations.length} (${metrics.escalationQuestions} questions); rounds: ${metrics.rounds}; contract changes: ${metrics.contractChanges}`,
  `- questions to the owner: ${metrics.ownerQuestions.first} first, ${metrics.ownerQuestions.escalated} from escalations`,
  `- after the merge: ${metrics.contractFaults} contract faults, ${metrics.mergeFindings} finding lines (\`findings.txt\`)`,
  `- validate attempts (\`compile.ts --check\`, all sessions): ${metrics.compileChecks}; check runs (\`check.sh\`, all sessions): ${metrics.checkRuns}`,
  `- final check by the driver: ${metrics.end} (\`logs/p5/final-check.txt\`)`, "", "## Driver events", "", "```", ...events.map((e) => `${e.n} ${e.state} -> ${e.event}`), "```", "", "## Driver log", "", "```", ...dl, "```", ""];
writeFileSync(join(out, "LOG.md"), L.join("\n"));
console.log(`staged ${out}`);
