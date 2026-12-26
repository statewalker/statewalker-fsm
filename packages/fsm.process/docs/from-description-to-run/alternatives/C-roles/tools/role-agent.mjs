#!/usr/bin/env node
// role-agent.mjs: the engine's agent command for alternative C (long-lived role sessions).
// The engine runs it as a `cmd:` agent (`--agent "node role-agent.mjs {promptFile} …"`), once per agent state visit,
// in a fresh copy of the instance's files. It runs `claude -p` like the engine's claude preset, with two changes:
//  - a prompt holding the line `Role session: <role>` continues that role's one Claude session (`--resume <id>`;
//    the first call of a role starts it with `--session-id <id>`), so what the role learnt in an earlier state stays
//    in its context; a prompt with no such line runs a fresh session, as the preset does;
//  - every call is logged: its stream-json lines (calls/<n>-<role>-<state>.jsonl) and one summary line in
//    calls.jsonl (state, role, session, resumed, seconds, cost, tokens, models, tool counts), the metrics' source,
//    since the engine's text parser records no usage for a `cmd:` agent.
// Arguments: promptFile mcpConfigFile allowedTools ownTools outputsSchemaFile model effort.
// Environment: C_ROLE_HOME (sessions.json and the logs; none: fresh sessions, no logs), C_ADD_DIRS (':'-separated
// folders the agent may read and write besides its working directory: the library's work folder, the repository).
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [promptFile, mcpConfigFile, allowedTools, ownTools, schemaFile, model, effort] = process.argv.slice(2);
const prompt = readFileSync(promptFile, "utf8");
const role = /^Role session: ([a-z][\w-]*)\s*$/m.exec(prompt)?.[1];
const state = (/^# (.+)$/m.exec(prompt)?.[1] ?? "unknown").split(" › ").join("/");
const home = process.env.C_ROLE_HOME;
const t0 = Date.now();

let sessionId;
let resumed = false;
const sessionsFile = home ? join(home, "sessions.json") : undefined;
if (home) mkdirSync(join(home, "calls"), { recursive: true });
const sessions = sessionsFile && existsSync(sessionsFile) ? JSON.parse(readFileSync(sessionsFile, "utf8")) : {};
const args = ["-p", "--output-format", "stream-json", "--verbose", "--mcp-config", mcpConfigFile, "--strict-mcp-config",
  "--tools", ownTools ?? "", "--allowedTools", allowedTools ?? "", "--permission-mode", "dontAsk"];
if (model) args.push("--model", model);
if (effort) args.push("--effort", effort);
args.push("--json-schema", readFileSync(schemaFile, "utf8"));
for (const d of (process.env.C_ADD_DIRS ?? "").split(":").filter(Boolean)) args.push("--add-dir", d);
if (role && home) {
  if (sessions[role]) {
    sessionId = sessions[role];
    resumed = true;
    args.push("--resume", sessionId);
  } else {
    sessionId = randomUUID();
    sessions[role] = sessionId;
    writeFileSync(sessionsFile, `${JSON.stringify(sessions, null, 1)}\n`);
    args.push("--session-id", sessionId);
  }
} else args.push("--no-session-persistence");

const seq = home ? String((existsSync(join(home, "calls.jsonl")) ? readFileSync(join(home, "calls.jsonl"), "utf8").split("\n").filter(Boolean).length : 0) + 1).padStart(3, "0") : "0";
const log = home ? join(home, "calls", `${seq}-${role ?? "fresh"}-${state.replace(/[^\w.-]+/g, "_")}.jsonl`) : undefined;
const tools = {};
let result;
const summary = (exit) => {
  if (!home) return;
  const u = result?.usage ?? {};
  appendFileSync(join(home, "calls.jsonl"), `${JSON.stringify({
    seq: Number(seq), state, role: role ?? null, sessionId: sessionId ?? null, resumed, model, effort,
    start: new Date(t0).toISOString(), sec: Math.round((Date.now() - t0) / 1000), exit,
    costUsd: result?.total_cost_usd ?? null, turns: result?.num_turns ?? null,
    tokens: { in: u.input_tokens ?? 0, out: u.output_tokens ?? 0, cacheRead: u.cache_read_input_tokens ?? 0, cacheWrite: u.cache_creation_input_tokens ?? 0 },
    models: Object.fromEntries(Object.entries(result?.modelUsage ?? {}).map(([m, x]) => [m, x.costUSD ?? 0])),
    tools, isError: result?.is_error ?? null,
  })}\n`);
};

const child = spawn("claude", args, { stdio: ["pipe", "pipe", "inherit"], env: process.env });
let buf = "";
child.stdout.setEncoding("utf8");
child.stdout.on("data", (chunk) => {
  buf += chunk;
  let i;
  while ((i = buf.indexOf("\n")) >= 0) {
    const line = buf.slice(0, i);
    buf = buf.slice(i + 1);
    if (!line.trim()) continue;
    if (log) appendFileSync(log, `${line}\n`);
    let m;
    try {
      m = JSON.parse(line);
    } catch {
      continue;
    }
    if (m.type === "assistant") {
      for (const b of m.message?.content ?? []) {
        if (b.type === "tool_use") {
          const name = String(b.name).replace(/^mcp__fsm__/, "fsm.");
          tools[name] = (tools[name] ?? 0) + 1;
          process.stdout.write(`tool ${name}\n`);
        } else if (b.type === "text" && b.text?.trim()) process.stdout.write(`${b.text.trim().split("\n")[0].slice(0, 200)}\n`);
      }
    } else if (m.type === "result") result = m;
  }
});
const stop = (sig) => () => {
  child.kill(sig);
};
process.on("SIGTERM", stop("SIGTERM"));
process.on("SIGINT", stop("SIGINT"));
child.stdin.end(prompt);
child.on("close", (code, sig) => {
  summary(code ?? sig);
  if (result) process.stdout.write(`done: ${result.subtype} ${result.num_turns} turns $${result.total_cost_usd}${resumed ? " (resumed)" : ""}\n`);
  if (result?.is_error) {
    process.stderr.write(`the agent reported an error: ${String(result.result ?? result.subtype).slice(0, 500)}\n`);
    process.exit(1);
  }
  process.exit(code ?? 1);
});
