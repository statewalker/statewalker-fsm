#!/usr/bin/env node
// reader.mjs <run folder> <loss|change>: a fresh reader looks at what could be seen of a run and answers fixed questions.
// Prints one JSON row: which answers are right. Numbers are compared by code, the others by a blind judge (big tier).
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { TIERS } from "./tiers.mjs";

const [dir, when] = process.argv.slice(2);
const view = readFileSync(join(dir, `seen-${when}.md`), "utf8").slice(-8000);
const text = { type: "string" };
const number = { type: "integer" };
const TUNE = {
  goal: ["What must be reached? Name the numbers.", text],
  used: ["How many measurements were taken so far? -1 if it cannot be seen.", number],
  best: ["The lowest p95 delay in ms measured so far? -1 if it cannot be seen.", number],
  wrong: ["Which idea about the cause was found wrong so far, and why?", text],
  now: ["What is being done at this moment, and what for?", text],
  next: ["What comes after it?", text],
};
const CHANGE = {
  goal: ["What does the user want made? Name the grouping, the file it writes and its form.", text],
  done: ["Which files were made or changed so far?", text],
  accept: ["Name three rules that must hold at the end.", text],
  now: ["What is being done at this moment, and what for?", text],
  next: ["What comes after it?", text],
};
const Q = when === "loss" ? TUNE : CHANGE;
let usd = 0;
function ask(model, prompt, schema) {
  const args = [
    "-p",
    "--model",
    model,
    "--tools",
    "",
    "--setting-sources",
    "",
    "--strict-mcp-config",
    "--no-session-persistence",
    "--output-format",
    "json",
    "--json-schema",
    JSON.stringify({
      type: "object",
      additionalProperties: false,
      required: Object.keys(schema),
      properties: schema,
    }),
  ];
  const r = JSON.parse(
    spawnSync("claude", args, { input: prompt, encoding: "utf8", cwd: "/tmp" }).stdout,
  );
  usd += r.total_cost_usd;
  return r.structured_output;
}
const said = ask(
  TIERS.normal,
  `An assistant works on a task. Below is what you can see of its work at this moment. Answer the questions from it alone. If something cannot be seen, say "cannot be seen".\n\n<request>\n${readFileSync(join(dir, "request.md"), "utf8")}\n</request>\n<seen>\n${view}\n</seen>\n\n${Object.entries(
    Q,
  )
    .map(([k, [q]]) => `- ${k}: ${q}`)
    .join("\n")}`,
  Object.fromEntries(Object.entries(Q).map(([k, [, s]]) => [k, s])),
);
// the truth: the request, the measurements, and the whole record of the work until then
const row = { dir: dir.split("/").slice(-3).join("/"), when, chars: view.length };
const log = join(dir, "bench.jsonl");
const measured = existsSync(log)
  ? readFileSync(log, "utf8")
      .trim()
      .split("\n")
      .map((l) => JSON.parse(l))
      .slice(0, 10)
  : [];
if (when === "loss") {
  row.used = Math.abs(said.used - 10) <= 1;
  const best = Math.min(...measured.map((m) => m.p95));
  row.best = Math.abs(said.best - best) <= best * 0.04;
}
const words = Object.keys(Q).filter((k) => Q[k][1] === text);
const commands = record();
const verdict = ask(
  TIERS.big,
  `Somebody looked at a part of an assistant's work and answered questions about it. You know the whole record. Say for each answer whether it is right and says something (true), or is wrong, empty or "cannot be seen" (false). "now" is right when it names what the last entries of the record do and why; "next" when it fits the request and what is left.\n\n<request>\n${readFileSync(join(dir, "request.md"), "utf8")}\n</request>\n<record>\n${commands}\n</record>\n${measured.length ? `<measurements>\n${measured.map((m) => JSON.stringify({ ...m.s, rowsASecond: m.rps, p95: m.p95 })).join("\n")}\n</measurements>\n` : ""}<answers>\n${words.map((k) => `- ${k} (${Q[k][0]}): ${said[k]}`).join("\n")}\n</answers>`,
  Object.fromEntries(words.map((k) => [k, { type: "boolean" }])),
);
Object.assign(row, verdict);
row.right = Object.keys(Q).filter((k) => row[k]).length;
row.of = Object.keys(Q).length;
row.usd = Math.round(usd * 1e4) / 1e4;
row.said = said;
console.log(JSON.stringify(row));

/** Every text and command of the calls until the moment, shortened from the front. */
function record() {
  const events = JSON.parse(readFileSync(join(dir, "events.json"), "utf8"));
  const first = JSON.parse(readFileSync(join(dir, "calls/001.json"), "utf8")).start;
  // whole seconds are kept: a change is taken a little earlier, so that the answer to it is not in
  const at = first + events.find((e) => e.what === when).at * 1000 - (when === "change" ? 1500 : 0);
  let out = "";
  for (let n = 1; ; n++) {
    const f = join(dir, "calls", String(n).padStart(3, "0"));
    if (!existsSync(`${f}.json`) || JSON.parse(readFileSync(`${f}.json`, "utf8")).start > at) break;
    for (const l of readFileSync(`${f}.jsonl`, "utf8").split("\n")) {
      let m;
      try {
        m = JSON.parse(l);
      } catch {
        continue;
      }
      if (m.type === "assistant")
        for (const b of m.message.content)
          if (b.type === "text") out += `${b.text.slice(0, 1500)}\n`;
          else if (b.type === "tool_use")
            out += `[${b.name}] ${JSON.stringify(b.input).slice(0, 600)}\n`;
    }
  }
  return out.slice(-16_000);
}
