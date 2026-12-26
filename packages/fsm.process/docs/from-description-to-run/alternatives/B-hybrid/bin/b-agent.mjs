#!/usr/bin/env node
// The hybrid's agent command: the engine's CLI runs it for every agent state (`--agent "node b-agent.mjs {promptFile}
// {dir} {model} {effort} {outputsSchemaFile} {ownTools}"`). It plays a state in one of two ways, by the model its tier
// maps to:
//   - model `code` (the edge tier: `--tier edge=code`): a code player (players.mjs) does the state's work, no model;
//   - any other model: `claude -p --output-format stream-json`, with the prompt's instructions, the state's own tools
//     and its outputs' JSON Schema (structured output). A prompt holding `<!-- session: keep -->` keeps one Claude
//     session across the state's visits: the first visit starts it (`--session-id`), every later one resumes it
//     (`--resume`), so a send-back reaches the session that did the work, with its context. That session's working
//     directory is the work folder (`target`): its files are written there as it goes and stay there whatever ends the
//     call (a timeout kills the call, never the files). Other states run in a fresh session in the step's folder.
// The outputs go back through the call's MCP tool `submit_outputs` (FSM_MCP_URL, FSM_MCP_TOKEN). Every call is logged
// under $B_RUN_DIR (default: <target>/../.b-<name>): calls/<n>-<State>.jsonl (the stream), calls.jsonl (one line per
// call: state, model, effort, seconds, cost, tokens, session, resumed, end), sessions.json (state → session id).
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { players } from "./players.mjs";

const [promptFile, dir, model, effort, schemaFile, ownTools = ""] = process.argv.slice(2);
const prompt = readFileSync(promptFile, "utf8");
const state = (/^# (.+)$/m.exec(prompt)?.[1] ?? "Agent").split(" › ").at(-1).trim();
const vars = parseVariables(prompt);
const schema = JSON.parse(readFileSync(schemaFile, "utf8"));
const target = typeof vars.target === "string" ? resolve(vars.target) : undefined;
const runDir = resolve(process.env.B_RUN_DIR ?? (target ? join(dirname(target), `.b-${basename(target)}`) : join(dir, ".b")));
mkdirSync(join(runDir, "calls"), { recursive: true });
const started = Date.now();
const callNo = (existsSync(join(runDir, "calls.jsonl")) ? readFileSync(join(runDir, "calls.jsonl"), "utf8").split("\n").filter(Boolean).length : 0) + 1;
const record = { n: callNo, state, model, effort, startedAt: new Date(started).toISOString() };
let finished = false;
const finish = (extra) => {
  if (finished) return;
  finished = true;
  appendFileSync(join(runDir, "calls.jsonl"), `${JSON.stringify({ ...record, ...extra, sec: Math.round((Date.now() - started) / 100) / 10 })}\n`);
};

/** Input variables as the prompt shows them: "- variable `x` = <JSON>[ — description]", own and inherited. */
function parseVariables(text) {
  const out = {};
  for (const line of text.split("\n")) {
    const m = /^\s*- variable `([^`]+)` = (.*)$/.exec(line);
    if (!m || m[1] in out) continue;
    const rest = m[2];
    const ends = [...rest.matchAll(/ — /g)].map((x) => x.index).concat(rest.length);
    for (const at of ends)
      try {
        out[m[1]] = JSON.parse(rest.slice(0, at));
        break;
      } catch {}
  }
  return out;
}

async function submit(outputs) {
  const url = process.env.FSM_MCP_URL;
  if (!url) throw new Error("FSM_MCP_URL is not set: b-agent.mjs runs as the engine's agent command");
  const res = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json, text/event-stream", authorization: `Bearer ${process.env.FSM_MCP_TOKEN}` },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "submit_outputs", arguments: outputs } }),
  });
  const body = await res.text();
  if (!res.ok || /"isError":\s*true/.test(body)) throw new Error(`submit_outputs refused: ${res.status} ${body.slice(0, 300)}`);
}

/** The prompt for claude: the engine's, its workspace and result sections replaced by this call's. */
function claudePrompt(cwd) {
  const cut = prompt.indexOf("\n## Your workspace\n");
  const body = cut >= 0 ? prompt.slice(0, cut) : prompt;
  return [
    body.trim(),
    "",
    "## Your workspace (this call)",
    "",
    `- The step's folder, "the folder of files you are given": \`${dir}\`. Its declared input files are there; write the step's declared output files there, by absolute path.`,
    `- Your working directory: \`${cwd}\`.${cwd === target ? " It is the work folder: what you write there is kept as you write it." : ""}`,
    "- Keep temporary files in `./.scratch/` of your working directory, never a fixed `/tmp/...` path: other runs share `/tmp`.",
    "",
    "## Your result",
    "",
    "End the turn with the step's output variables as your structured output (the JSON Schema you were given): those are the outputs, nothing else is read.",
    "",
  ].join("\n");
}

/** The session's cumulative cost at its last logged call (calls.jsonl), 0 when none. */
function previousSessionCost(session) {
  const file = join(runDir, "calls.jsonl");
  if (!existsSync(file)) return 0;
  let last = 0;
  for (const line of readFileSync(file, "utf8").split("\n").filter(Boolean)) {
    try {
      const c = JSON.parse(line);
      if (c.session === session) last = c.sessionCostUsd ?? c.costUsd ?? last;
    } catch {}
  }
  return last;
}

function runClaude() {
  const keep = prompt.includes("<!-- session: keep -->");
  const cwd = keep && target ? target : dir;
  mkdirSync(cwd, { recursive: true });
  const sessionsFile = join(runDir, "sessions.json");
  const sessions = existsSync(sessionsFile) ? JSON.parse(readFileSync(sessionsFile, "utf8")) : {};
  const known = keep ? sessions[state] : undefined;
  const session = known ?? randomUUID();
  if (keep && !known) writeFileSync(sessionsFile, `${JSON.stringify({ ...sessions, [state]: session }, null, 1)}\n`);
  record.session = session;
  record.resumed = Boolean(known);
  const repo = resolve(dirname(fileURLToPath(import.meta.url)), "../../../../../../..");
  const dirs = [...new Set([dir, cwd, target, vars.skillDir, repo, typeof vars.source === "string" ? dirname(vars.source) : undefined].filter((d) => typeof d === "string" && existsSync(d)))];
  const tools = ownTools.split(",").filter(Boolean).join(",") || "Read";
  const args = [
    "-p", "--output-format", "stream-json", "--verbose",
    ...(known ? ["--resume", known] : ["--session-id", session]),
    "--model", model, "--effort", effort,
    "--tools", tools, "--allowedTools", tools, "--permission-mode", "dontAsk", "--strict-mcp-config",
    ...dirs.flatMap((d) => ["--add-dir", d]),
    "--json-schema", JSON.stringify(schema),
  ];
  const log = join(runDir, "calls", `${String(callNo).padStart(2, "0")}-${state}.jsonl`);
  record.log = log;
  writeFileSync(log, "");
  const usage = { inputTokens: 0, outputTokens: 0, cacheReadTokens: 0, cacheWriteTokens: 0 };
  const seen = new Set();
  return new Promise((resolveRun, reject) => {
    const child = spawn(process.env.B_CLAUDE ?? "claude", args, { cwd, stdio: ["pipe", "pipe", "pipe"], env: { ...process.env, MCP_TOOL_TIMEOUT: "86400000" } });
    const stop = (sig) => {
      child.kill("SIGTERM");
      finish({ end: `killed (${sig})`, partial: true, ...usage });
      process.exit(143);
    };
    process.on("SIGTERM", () => stop("SIGTERM"));
    process.on("SIGINT", () => stop("SIGINT"));
    let result;
    let buf = "";
    let stderr = "";
    child.stdout.on("data", (chunk) => {
      buf += chunk;
      let i;
      while ((i = buf.indexOf("\n")) >= 0) {
        const line = buf.slice(0, i);
        buf = buf.slice(i + 1);
        if (!line.startsWith('{"type":"stream_event"')) appendFileSync(log, `${line}\n`); // partial deltas: not kept
        let msg;
        try {
          msg = JSON.parse(line);
        } catch {
          continue;
        }
        const u = msg.type === "assistant" ? msg.message?.usage : undefined;
        if (u && msg.message?.id && !seen.has(msg.message.id)) {
          seen.add(msg.message.id);
          usage.inputTokens += u.input_tokens ?? 0;
          usage.outputTokens += u.output_tokens ?? 0;
          usage.cacheReadTokens += u.cache_read_input_tokens ?? 0;
          usage.cacheWriteTokens += u.cache_creation_input_tokens ?? 0;
        }
        if (msg.type === "result") result = msg;
      }
    });
    child.stderr.on("data", (c) => (stderr = (stderr + c).slice(-4000)));
    child.on("error", reject);
    child.on("close", (code) => {
      if (!result) return reject(new Error(`claude ended (${code}) without a result: ${stderr.trim().slice(-500)}`));
      const u = result.usage ?? {};
      Object.assign(record, {
        // a resumed session reports its cumulative total: the call's own cost is the rise since the session's last call
        sessionCostUsd: result.total_cost_usd,
        costUsd: Math.max(0, (result.total_cost_usd ?? 0) - (record.resumed ? previousSessionCost(record.session) : 0)),
        inputTokens: u.input_tokens, outputTokens: u.output_tokens, cacheReadTokens: u.cache_read_input_tokens, cacheWriteTokens: u.cache_creation_input_tokens,
        turns: result.num_turns, models: Object.keys(result.modelUsage ?? {}),
      });
      if (result.is_error) return reject(new Error(`claude reported an error: ${String(result.result ?? result.subtype).slice(0, 500)}`));
      const outputs = result.structured_output;
      if (!outputs || typeof outputs !== "object") return reject(new Error(`claude gave no structured output: ${String(result.result).slice(0, 300)}`));
      resolveRun(outputs);
    });
    child.stdin.end(claudePrompt(cwd));
  });
}

try {
  const outputs = model === "code" ? await players[state]?.({ vars, dir, prompt }) : await runClaude();
  if (!outputs) throw new Error(`no code player for ${state}`);
  await submit(outputs);
  finish({ end: "done", event: outputs.event });
  console.log(`${state}: ${outputs.event ?? "done"}${model === "code" ? " (code)" : ` (${model}, ${record.resumed ? "resumed" : "new"} session ${record.session})`}`);
} catch (e) {
  finish({ end: "error", error: String(e?.message ?? e).slice(0, 500) });
  console.error(String(e?.message ?? e));
  process.exit(1);
}
