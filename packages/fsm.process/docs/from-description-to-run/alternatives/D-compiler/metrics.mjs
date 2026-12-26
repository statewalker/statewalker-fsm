// metrics.mjs <run .d folder> [--log <scenario> <tag>]: metrics.json (default) or LOG.md of one D run, from the
// stages' timestamps (stages.txt), each agent call's stream-json result line, and the ops log (compile/check runs).
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
const [dir, flag, sc, tag] = process.argv.slice(2);
const stages = readFileSync(join(dir, "stages.txt"), "utf8").trim().split("\n").map((l) => { const [name, t0, t1, rc] = l.split(" "); return { name, t0: +t0, t1: +t1, rc: +rc }; });
const perStage = {};
let cost = 0, calls = 0;
const tokens = { in: 0, out: 0, cacheRead: 0, cacheWrite: 0 };
const models = {};
for (const s of stages) {
  const st = (perStage[s.name] ??= { calls: 0, sec: 0, costUsd: 0, models: {}, turns: 0, exit: s.rc });
  st.sec += s.t1 - s.t0;
  const f = join(dir, s.name === "expert" ? "expert/../expert.jsonl" : `${s.name}.jsonl`);
  const file = existsSync(join(dir, `${s.name}.jsonl`)) ? join(dir, `${s.name}.jsonl`) : existsSync(join(dir, "expert", `${s.name}.jsonl`)) ? join(dir, "expert", `${s.name}.jsonl`) : undefined;
  if (!file) continue;
  const lines = readFileSync(file, "utf8").split("\n").filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
  const init = lines.find((m) => m.type === "system" && m.subtype === "init");
  const res = lines.filter((m) => m.type === "result").pop();
  st.calls++; calls++;
  if (init?.model) st.models[init.model] = 0;
  if (res) {
    st.costUsd = Math.round((st.costUsd + (res.total_cost_usd ?? 0)) * 10000) / 10000; cost += res.total_cost_usd ?? 0;
    st.turns += res.num_turns ?? 0;
    const u = res.usage ?? {};
    tokens.in += u.input_tokens ?? 0; tokens.out += u.output_tokens ?? 0; tokens.cacheRead += u.cache_read_input_tokens ?? 0; tokens.cacheWrite += u.cache_creation_input_tokens ?? 0;
    for (const [m, x] of Object.entries(res.modelUsage ?? {})) { st.models[m] = Math.round(((st.models[m] ?? 0) + (x.costUSD ?? 0)) * 10000) / 10000; models[m] = Math.round(((models[m] ?? 0) + (x.costUSD ?? 0)) * 10000) / 10000; }
  } else st.timedOutOrFailed = true;
}
const ops = existsSync(join(dir, "ops.log")) ? readFileSync(join(dir, "ops.log"), "utf8").trim().split("\n").filter(Boolean) : [];
const compileChecks = ops.filter((l) => / compile --check/.test(l)).length;
const checkRuns = ops.filter((l) => / check\.sh/.test(l)).length;
const wall = Math.max(...stages.map((s) => s.t1)) - Math.min(...stages.map((s) => s.t0));
const expertSec = perStage.expert?.sec ?? 0;
const final = readFileSync(join(dir, "final-check.txt"), "utf8");
const m = { tag, scenario: sc, end: /check: ok/.test(final) ? "verified" : "unverified", wallSec: wall, expertSec, machineSec: wall - expertSec, agentCalls: calls, reworkCalls: Math.max(0, checkRuns - 1), compileChecks, checkRuns,
  costUsd: Math.round(cost * 100) / 100, models, tokens, perStage, questions: (() => { try { return JSON.parse(readFileSync(join(dir, "../questions.json"), "utf8")).questions.length; } catch { return 0; } })() };
if (flag !== "--log") { console.log(JSON.stringify(m, null, 1)); process.exit(0); }
const L = [`# LOG: D (compiler) run ${tag}, ${sc}`, "", "This run was made by the D pipeline (`alternatives/D-compiler/run.sh`), not a skill session: one writer agent session (two calls: write the model, then fix it against the checks), one expert call, and the compiler. Validate and check runs below are the writer's (`logs/d/ops.log`); the driver's final check is not counted.", ""];
L.push("| stage | calls | sec | cost | models | exit |", "| --- | --- | --- | --- | --- | --- |");
for (const [k, v] of Object.entries(perStage)) L.push(`| ${k} | ${v.calls} | ${v.sec} | $${v.costUsd} | ${Object.keys(v.models).join(", ") || "-"} | ${v.exit}${v.timedOutOrFailed ? " (no result: timed out or failed)" : ""} |`);
L.push("", `- wall time: ${wall} s; expert wait: ${expertSec} s; machine time: ${wall - expertSec} s (${(Math.round((wall - expertSec) / 6) / 10)} min)`, `- agent calls: ${calls}; cost: $${m.costUsd}; tokens: in ${tokens.in}, out ${tokens.out}, cache read ${tokens.cacheRead}, cache write ${tokens.cacheWrite}`, `- validate attempts (the writer's \`compile.ts --check\` runs, the model's schema and semantics): ${compileChecks}`, `- check runs (the writer's \`check.sh\`: compile, validate --strict, layers, generated paths): ${checkRuns}`, `- questions to the owner: ${m.questions}`, `- final check by the driver: ${m.end} (\`logs/d/final-check.txt\`, last line: ${final.trim().split("\n").pop()})`, "", "## Driver log", "", "```", readFileSync(join(dir, "driver.log"), "utf8").trim(), "```", "", "## Operations (writer)", "", "```", ops.join("\n"), "```", "");
console.log(L.join("\n"));
