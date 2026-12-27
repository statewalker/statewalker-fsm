// transcript.mjs <call.jsonl> <out.txt>: a readable transcript of one stream-json call
import { readFileSync, writeFileSync } from "node:fs";
const ls = readFileSync(process.argv[2], "utf8").split("\n").filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
const out = [];
for (const m of ls) {
  if (m.type === "assistant") for (const c of m.message?.content ?? []) {
    if (c.type === "text") out.push("ASSISTANT: " + c.text);
    if (c.type === "tool_use") out.push("TOOL " + c.name + ": " + JSON.stringify(c.input).slice(0, 400));
  }
  if (m.type === "user") for (const c of m.message?.content ?? []) if (c.type === "tool_result") out.push("RESULT: " + String(typeof c.content === "string" ? c.content : JSON.stringify(c.content)).slice(0, 600));
  if (m.type === "result") out.push("END: " + JSON.stringify({ cost: m.total_cost_usd, turns: m.num_turns, ms: m.duration_ms }));
}
writeFileSync(process.argv[3], out.join("\n") + "\n");
