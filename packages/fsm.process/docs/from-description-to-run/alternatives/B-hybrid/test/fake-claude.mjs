#!/usr/bin/env node
// A fake `claude -p --output-format stream-json` for test/agent.test.sh: Design copies the skill's example into its
// working directory (the work folder) and appends to LOG.md each turn; with FAKE_SLEEP it writes first, then sleeps
// (a turn the shell's deadline ends). Verify sends back on its first call, passes later. It logs its argv to
// $FAKE_LOG, and prints a stream-json result with the structured output.
import { appendFileSync, cpSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const args = process.argv.slice(2);
let prompt = "";
for await (const c of process.stdin) prompt += c;
const state = (/^# (.+)$/m.exec(prompt)?.[1] ?? "").split(" › ").at(-1);
appendFileSync(process.env.FAKE_LOG, `${JSON.stringify({ state, cwd: process.cwd(), args })}\n`);
const say = (o) => process.stdout.write(`${JSON.stringify(o)}\n`);
say({ type: "system", subtype: "init" });
say({ type: "assistant", message: { id: `m-${Date.now()}`, usage: { input_tokens: 10, output_tokens: 20 }, content: [{ type: "text", text: "working" }] } });
let out;
if (state === "Design") {
  const skill = process.env.FAKE_SKILL;
  if (!existsSync("processes")) cpSync(join(skill, "example"), ".", { recursive: true });
  writeFileSync("RESULT.md", existsSync("RESULT.md") ? readFileSync("RESULT.md", "utf8") : "# RESULT\n\nThe fake design.\n");
  appendFileSync("LOG.md", `turn ${args.includes("--resume") ? "resumed" : "new"}: ${/## How the previous visit ended\n\n(.*)/.exec(prompt)?.[1] ?? "first"}\n`);
  if (process.env.FAKE_SLEEP) await new Promise((r) => setTimeout(r, Number(process.env.FAKE_SLEEP)));
  out = { event: "done", summary: "fake design turn" };
} else if (state === "Verify") {
  const n = readFileSync(process.env.FAKE_LOG, "utf8").split("\n").filter((l) => l.includes('"state":"Verify"')).length;
  out = n === 1 ? { event: "sentBack", reviewFindings: ["C3 MAPPING.md: a fake finding. Fix: a fake fix."] } : { event: "passed", reviewFindings: [] };
}
say({ type: "result", subtype: "success", is_error: false, num_turns: 1, total_cost_usd: 0.01, usage: { input_tokens: 10, output_tokens: 20 }, modelUsage: { [args[args.indexOf("--model") + 1]]: {} }, session_id: "x", structured_output: out });
