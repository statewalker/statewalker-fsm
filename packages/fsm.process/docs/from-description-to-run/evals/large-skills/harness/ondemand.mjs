// ondemand.mjs <skill> <case> <rep>: the third side. <skill>/stages.json lists the skill's stages: each has a goal, its
// part of the skill, acceptance criteria, optionally a `check` by code, and `open`, its detailed steps.
// A stage runs as one call. Its criteria are judged by the code check where there is one, then by a critic with a fresh
// context. After two failures the stage alone is opened: its steps run one call each, with the same inputs, outputs and
// criteria, and with what the failed attempts left; at most two rounds. stages.jsonl records every call.
import { appendFileSync, cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { charge, claude, cleanEnv, fail, guard, HARNESS, LARGE, MODEL, S, sh } from "./lib.mjs";

const [skill, kase, rep = "1"] = process.argv.slice(2);
if (!kase) fail("usage: ondemand.mjs <skill> <case> <rep>");
const W = join(S, "runs", kase, `ondemand-${rep}`);
if (existsSync(W)) fail(`${W} exists: look at it first`);
guard(2);
const work = join(W, "work");
mkdirSync(join(W, "critic"), { recursive: true });
cpSync(join(S, "material", kase), work, { recursive: true, verbatimSymlinks: true });
cpSync(join(S, "skills", skill), join(work, "skill"), { recursive: true });
mkdirSync(join(work, "notes"));
const request = readFileSync(join(LARGE, skill, "cases", kase, "request.md"), "utf8").trim();
const { stages } = JSON.parse(readFileSync(join(LARGE, skill, "stages.json"), "utf8"));
const tools = ["Read", "Write", "Edit", "Glob", "Grep", "Bash"];
const start = Date.now();
let usd = 0;
let calls = 0;
const events = [];

async function call(stage, role, prompt, options = {}) {
  const t = Date.now();
  const r = await claude(prompt, { model: MODEL, cwd: work, tools, budget: 2, timeout: 20 * 60_000, ...options });
  usd += r.usd;
  calls += 1;
  if (role !== "critic") events.push(r.out);
  const row = { stage: stage.key, role, usd: r.usd, sec: Math.round((Date.now() - t) / 1000) };
  appendFileSync(join(W, "stages.jsonl"), `${JSON.stringify(row)}\n`);
  return { text: r.end?.result ?? "" };
}

const criteria = (stage) => stage.criteria.map((c, i) => `${i + 1}. ${c}`).join("\n");
const frame = (stage) => `You do one stage of a larger piece of work: **${stage.key}**. Do this stage and no other.

# The request the whole work answers

${request}

The material is in the current folder. Work offline: use no network. The skill's reference files are in \`skill/\`. Earlier stages left their results in \`notes/\` and in the material: read them first.

# This stage

Goal: ${stage.goal}

It is accepted when all of this holds, and somebody else checks it:
${criteria(stage)}`;

async function accepted(stage, attempt) {
  const by = [];
  if (stage.check) {
    const r = await sh("bash", [join(HARNESS, "checks", stage.check), work], { cwd: work, env: cleanEnv(), timeout: 300_000 });
    if (r.code) by.push(`The check by code failed:\n${(r.out + r.err).slice(-1500)}`);
  }
  if (!by.length && !stage.codeOnly) {
    const { text } = await call(stage, "critic", `You check whether one stage of a piece of work meets its acceptance criteria. Look for yourself in the current folder: read the files, run what has to be run; change nothing. Be strict about facts and indifferent to style.

# The request

${request}

# The stage: ${stage.key}

Goal: ${stage.goal}
What it wrote: \`notes/${stage.key}.md\`, and changes in the material where the stage makes any.

# The criteria

${criteria(stage)}

Reply with one JSON object and nothing else: {"unmet": [{"n": 1, "why": "<what is missing or wrong, concretely>"}]}, the list empty when all hold.`, { tools: ["Read", "Glob", "Grep", "Bash"] });
    try {
      const { unmet } = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1));
      by.push(...unmet.map((u) => `Criterion ${u.n}: ${u.why}`));
    } catch {
      by.push(`the critic gave no verdict: ${text.slice(0, 300)}`);
    }
  }
  appendFileSync(join(W, "stages.jsonl"), `${JSON.stringify({ stage: stage.key, attempt, unmet: by })}\n`);
  return by;
}

const result = [];
for (const stage of stages) {
  const at = { usd, t: Date.now() };
  let unmet = [];
  let attempts = 0;
  let opened = 0;
  const because = () => (unmet.length ? `\n\n# Why the last attempt was not accepted\n\n${unmet.join("\n")}\n\nIts results are still there: keep what is right.` : "");
  for (; attempts < 2; ) {
    attempts += 1;
    await call(stage, "one call", `${frame(stage)}\n\nWhat the skill says about it:\n\n${stage.text}\n\nWrite what the later stages need to \`notes/${stage.key}.md\`.${because()}`);
    unmet = await accepted(stage, `attempt ${attempts}`);
    if (!unmet.length) break;
  }
  while (unmet.length && opened < 2) {
    opened += 1;
    for (const step of stage.open)
      await call(stage, `opened: ${step.key}`, `${frame(stage)}\n\nThe stage was opened into steps: ${stage.open.map((s) => s.key).join(", ")}. You do the step **${step.key}** and no other:\n\n${step.text}\n\nAdd its result to \`notes/${stage.key}.md\` under the heading \`## ${step.key}\`, replacing that section where it exists.${because()}`);
    unmet = await accepted(stage, `opened ${opened}`);
  }
  result.push({ stage: stage.key, attempts, opened, met: !unmet.length, unmet, usd: Math.round((usd - at.usd) * 1000) / 1000, sec: Math.round((Date.now() - at.t) / 1000) });
}
writeFileSync(join(W, "events.jsonl"), events.join("\n"));
charge(`run ondemand ${kase} ${rep}`, usd);
const metrics = {
  side: "ondemand", skill, case: kase, rep, model: MODEL, end: result.every((r) => r.met) ? "all stages accepted" : "ended with unmet criteria",
  usd: Math.round(usd * 1000) / 1000, calls, stages: result, expertUsd: 0, questions: 0, sec: Math.round((Date.now() - start) / 1000),
};
writeFileSync(join(W, "metrics.json"), `${JSON.stringify(metrics, null, 1)}\n`);
console.log(JSON.stringify(metrics));
