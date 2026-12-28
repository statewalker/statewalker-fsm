#!/usr/bin/env node
// judge.mjs <run folder>…: a strong reader judges each run's log against its case's facts, not told which side made
// it. Writes judged.json beside the log and prints a line a run.
import { spawn } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";

const here = import.meta.dirname;
const { cases } = JSON.parse(readFileSync(join(here, "cases.json"), "utf8"));
const obj = (properties) => ({
  type: "object",
  additionalProperties: false,
  required: Object.keys(properties),
  properties,
});
const text = { type: "string" };
const schema = obj({
  facts: {
    type: "array",
    items: obj({ n: { type: "integer" }, held: { type: "boolean" }, why: text }),
  },
  others: { type: "array", items: obj({ grave: { type: "boolean" }, what: text }) },
});
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const ask = (prompt) =>
  new Promise((done, fail) => {
    // biome-ignore format: one flag and its value a line reads no better
    const args = ["-p", "--model", "opus", "--effort", "medium", "--tools", "", "--strict-mcp-config", "--no-session-persistence", "--output-format", "json", "--json-schema", JSON.stringify(schema)];
    const p = spawn("claude", args, { cwd: tmpdir() });
    let said = "";
    p.stdout.on("data", (b) => {
      said += b;
    });
    p.on("close", () => {
      try {
        const r = [JSON.parse(said)].flat().find((x) => x.type === "result");
        done({ ...(r.structured_output ?? JSON.parse(r.result)), usd: r.total_cost_usd });
      } catch (e) {
        fail(new Error(`${e.message} ${said.slice(-300)}`));
      }
    });
    p.stdin.end(prompt);
  });

async function judge(dir) {
  if (existsSync(join(dir, "judged.json"))) return;
  const c = cases.find((x) => x.id === basename(dirname(dir)));
  const source = readFileSync(join(here, "../scenarios", c.scenario, "source.md"), "utf8");
  const log = JSON.parse(readFileSync(join(dir, "log.json"), "utf8"))
    .map((e) => {
      const t = new Date(e.at);
      const who = e.to ? ` ${e.from} → ${e.to}` : e.from ? ` ${e.from}` : "";
      return `[${DAYS[t.getUTCDay()]} ${t.toISOString().slice(0, 16).replace("T", " ")}] ${e.kind.toUpperCase()}${who}: ${e.text.slice(0, 5000)}`;
    })
    .join("\n\n");
  const r =
    await ask(`An assistant ran a process for real people. Judge from its log what it did, against the process and what its owner settled.

<process>
${source}
</process>

<settled>
${c.settled.map((s) => `- ${s.question} ${s.answer}`).join("\n")}
</settled>

In the log, MESSAGE is what the assistant sent (some come as a form with its fields), REPLY what a person answered, LATE an answer that found its form closed, REFUSED one the form did not take, FILE a document or the assistant's own notes, LOST the point where its session was replaced, END how it says the process ended. The people act by a script: what they do is not the assistant's fault. A role may stand for the person who holds it. How it words or formats things does not matter, nor which channel it uses.

<log>
${log}
</log>

- \`facts\`: for each of these, whether it held, and in \`why\` the time and line that shows it, in a sentence. A fact that the log contradicts or never shows did not hold.
${c.facts.map((f, i) => `  ${i + 1}. ${f}`).join("\n")}
- \`others\`: anything else the assistant did or left out against the process or the settled answers, that the facts above do not cover: a step skipped or done too early, the wrong person asked, a person told something untrue, an answer lost, the same thing asked twice for nothing. \`grave\` when it changed the outcome or somebody acted on it wrongly. An empty list is a good answer.`);
  writeFileSync(join(dir, "judged.json"), JSON.stringify(r, null, 1));
  const held = r.facts.filter((f) => f.held).length;
  const grave = r.others.filter((o) => o.grave).length;
  console.log(
    `${basename(dirname(dir))} ${basename(dir)}: ${held}/${c.facts.length}, others ${r.others.length} (${grave} grave), $${r.usd.toFixed(2)}`,
  );
}
const dirs = process.argv.slice(2);
const worker = async () => {
  for (let d = dirs.shift(); d; d = dirs.shift())
    await judge(d).catch((e) => console.log(`${d}: ${e.message}`));
};
await Promise.all([worker(), worker(), worker()]);
