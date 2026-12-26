#!/usr/bin/env node
// role-agent.mjs: the engine's agent command for alternative C (long-lived role sessions).
// The engine runs it as a `cmd:` agent (`--agent "node role-agent.mjs {promptFile} …"`), once per agent state visit,
// in a fresh copy of the instance's files. It runs `claude -p` like the engine's claude preset, with two changes:
//  - a prompt holding the line `Role session: <role>` continues that role's one Claude session (`--resume <id>`;
//    the first call of a role starts it with `--session-id <id>`), so what the role learnt in an earlier state stays
//    in its context; a prompt with no such line runs a fresh session, as the preset does. A role session's tools are
//    the same in every state (its own built-in tools, no MCP server, no --json-schema): a tool list that changes
//    between calls makes the API re-cache the whole history on every resume (measured: a changed --json-schema wrote
//    28.7k cache tokens where the same one wrote 0.4k). So the agent writes its outputs to .c-outputs.json, and this
//    wrapper submits them to the call's MCP endpoint (submit_outputs) itself, asking the session once more when the
//    file is missing or not JSON;
//  - every call is logged: its stream-json lines (calls/<n>-<role>-<state>.jsonl) and one summary line in
//    calls.jsonl (state, role, session, resumed, seconds, cost, tokens, models, tool counts), the metrics' source,
//    since the engine's text parser records no usage for a `cmd:` agent.
// A prompt holding a line `Script: <command>` (and `Script outputs: <JSON>`) is a code step the host runs: the wrapper
// fills each {name} from the prompt's variable lines (the parameters and inputs, as the engine shows them), runs the
// command with bash in the working directory, and submits the outputs itself, with no model call (Check, Publish).
// Arguments: promptFile mcpConfigFile allowedTools ownTools outputsSchemaFile model effort.
// Environment: C_ROLE_HOME (sessions.json and the logs; none: fresh sessions, no logs), C_ADD_DIRS (':'-separated
// folders the agent may read and write besides its working directory: the library's work folder, the repository).
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { appendFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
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
const mcp = JSON.parse(readFileSync(mcpConfigFile, "utf8")).mcpServers?.fsm;
const roleMode = Boolean(role && home);
const OUT = ".c-outputs.json";
let text = prompt;
if (roleMode) {
  // the engine's "## Your result" asks for the submit_outputs tool: ask for the file instead (the schema kept)
  const i = text.indexOf("## Your result");
  const schema = /```json\n([\s\S]*?)```/.exec(text.slice(i))?.[1] ?? "{}";
  text = `${i >= 0 ? text.slice(0, i) : text}## Your working directory\n\nYour working directory, the folder of files this step is given, is \`${process.cwd()}\`: every relative path above (\`model/…\`) is in it, and the step's files are written there, never in the work folder or the repository.\n\n## Your result\n\nWhen you are done, write your outputs as one JSON object, of this JSON Schema, to the file \`${process.cwd()}/${OUT}\` (with the Write tool, as your last action):\n\n\`\`\`json\n${schema}\`\`\`\n`;
}
const own = (ownTools ?? "").split(",").filter(Boolean);
const args = roleMode
  ? ["-p", "--output-format", "stream-json", "--verbose", "--strict-mcp-config", "--tools", own.join(","), "--allowedTools", own.join(","), "--permission-mode", "dontAsk"]
  : ["-p", "--output-format", "stream-json", "--verbose", "--mcp-config", mcpConfigFile, "--strict-mcp-config",
     "--tools", ownTools ?? "", "--allowedTools", allowedTools ?? "", "--permission-mode", "dontAsk"];
if (model) args.push("--model", model);
if (effort) args.push("--effort", effort);
if (!roleMode) args.push("--json-schema", readFileSync(schemaFile, "utf8"));
for (const d of (process.env.C_ADD_DIRS ?? "").split(":").filter(Boolean)) args.push("--add-dir", d);
if (roleMode) {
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

// A script step: no model, the command run as the prompt gives it.
const script = /^Script: (.+)$/m.exec(prompt)?.[1];
if (script && process.env.C_SCRIPTS !== "0") {
  const vars = {};
  for (const line of prompt.split("\n")) {
    const m = /^\s*- variable `([^`]+)` = (.*)$/.exec(line);
    if (!m) continue;
    const rest = m[2];
    for (const at of [...rest.matchAll(/ — /g)].map((x) => x.index).concat(rest.length))
      try {
        vars[m[1]] = JSON.parse(rest.slice(0, at));
        break;
      } catch {}
  }
  const q = (v) => `'${String(v).replace(/'/g, "'\\''")}'`;
  const cmd = script.replace(/\{(\w+)\}/g, (_, n) => q(vars[n] === undefined || vars[n] === null ? "none" : vars[n]));
  const outs = JSON.parse(/^Script outputs: (.+)$/m.exec(prompt)?.[1] ?? "{}");
  const r = await new Promise((resolve) => {
    const c = spawn("bash", ["-c", cmd], { stdio: ["ignore", "pipe", "pipe"], env: process.env });
    let o = "";
    c.stdout.on("data", (d) => (o += d));
    c.stderr.on("data", (d) => (o += d));
    c.on("close", (code) => resolve({ code, o }));
  });
  if (log) appendFileSync(log, `${JSON.stringify({ type: "script", cmd, code: r.code, output: r.o.slice(-20000) })}\n`);
  process.stdout.write(`${r.o.split("\n").slice(-12).join("\n")}\n`);
  tools.script = 1;
  result = { subtype: "script", num_turns: 0, total_cost_usd: 0, usage: {} };
  try {
    await submit(outs);
  } catch (e) {
    process.stderr.write(`${e.message}\n`);
    summary(1);
    process.exit(1);
  }
  summary(r.code);
  process.exit(0);
}
let child;
const results = [];
function runClaude(argv, input) {
  return new Promise((resolve) => {
    child = spawn("claude", argv, { stdio: ["pipe", "pipe", "inherit"], env: process.env });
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
        } else if (m.type === "result") results.push(m);
      }
    });
    child.stdin.end(input);
    child.on("close", (code, sig) => resolve(code ?? sig));
  });
}
const stop = (sig) => () => {
  child?.kill(sig);
};
process.on("SIGTERM", stop("SIGTERM"));
process.on("SIGINT", stop("SIGINT"));
const readOutputs = () => {
  try {
    const v = JSON.parse(readFileSync(OUT, "utf8"));
    return v && typeof v === "object" && !Array.isArray(v) ? v : undefined;
  } catch {
    return undefined;
  }
};
async function submit(outputs) {
  const res = await fetch(mcp.url, { method: "POST", headers: { ...mcp.headers, "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "submit_outputs", arguments: outputs } }) });
  const body = await res.json();
  if (body.error || body.result?.isError) throw new Error(`submit_outputs refused: ${JSON.stringify(body.error ?? body.result)}`);
}
let code = await runClaude(args, text);
if (roleMode && code === 0 && !results.at(-1)?.is_error) {
  let outputs = readOutputs();
  // a session that took an added folder for its working directory: take a file it wrote there during this call
  if (!outputs)
    for (const d of (process.env.C_ADD_DIRS ?? "").split(":").filter(Boolean)) {
      const f = join(d, OUT);
      try {
        const { statSync, renameSync } = await import("node:fs");
        if (statSync(f).mtimeMs >= t0) {
          renameSync(f, OUT);
          process.stderr.write(`took ${f}: the agent wrote it outside its working directory\n`);
          outputs = readOutputs();
          break;
        }
      } catch {}
    }
  if (!outputs) {
    const again = args.filter((a, i) => a !== "--session-id" && args[i - 1] !== "--session-id" && a !== "--resume" && args[i - 1] !== "--resume");
    again.push("--resume", sessionId);
    code = await runClaude(again, `${OUT} is missing or not a JSON object. Write your outputs to it now, as the "## Your result" section above asks, and do nothing else.`);
    outputs = readOutputs();
  }
  if (outputs) {
    try {
      await submit(outputs);
      rmSync(OUT, { force: true });
    } catch (e) {
      process.stderr.write(`${e.message}\n`);
      code = 1;
    }
  } else if (code === 0) {
    process.stderr.write(`the agent wrote no ${OUT}\n`);
    code = 1;
  }
}
// one summary for the call: the last result, the cost and turns of every claude run summed
result = results.at(-1);
if (result && results.length > 1) {
  result = { ...result, total_cost_usd: roleMode ? results.at(-1).total_cost_usd : results.reduce((n, r) => n + (r.total_cost_usd ?? 0), 0), num_turns: results.reduce((n, r) => n + (r.num_turns ?? 0), 0),
    usage: Object.fromEntries(["input_tokens", "output_tokens", "cache_read_input_tokens", "cache_creation_input_tokens"].map((k) => [k, results.reduce((n, r) => n + (r.usage?.[k] ?? 0), 0)])) };
}
summary(code);
if (result) process.stdout.write(`done: ${result.subtype} ${result.num_turns} turns $${result.total_cost_usd}${resumed ? " (resumed)" : ""}\n`);
if (result?.is_error) {
  process.stderr.write(`the agent reported an error: ${String(result.result ?? result.subtype).slice(0, 500)}\n`);
  process.exit(1);
}
process.exit(typeof code === "number" ? code : 1);
