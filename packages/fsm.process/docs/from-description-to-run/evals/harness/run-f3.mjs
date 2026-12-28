#!/usr/bin/env node
// run-f3.mjs <repo> <tag> <scenario>: Formalize3 on one scenario, end to end, without the real-agent trial.
//   <repo>: a copy of the repository without evals/, so no agent finds an answer key; its COMMIT file names the commit.
// The run lives in $SCRATCH/f3/<tag>/<scenario>/ (only a copy of source.md goes in). Each round of questions goes to a
// fresh expert that sees the source and the questions (expert-prompt.md). Run again after an interruption: it goes on.
// Then metrics.json (per-call cost and time) and the run are staged in evals/runs/<tag>/<scenario>/, which must not
// exist: a staged run is never replaced.
import { spawnSync } from "node:child_process";
import {
  appendFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const [repo, tag, sc] = process.argv.slice(2);
if (!sc || !process.env.SCRATCH) {
  console.log("usage: SCRATCH=<dir> run-f3.mjs <repo copy> <tag> <scenario>");
  process.exit(2);
}
const HARNESS = dirname(fileURLToPath(import.meta.url));
const EVALS = dirname(HARNESS);
const to = join(EVALS, "runs", tag, sc);
if (existsSync(to)) {
  console.log(`${to} exists: give the run another tag`);
  process.exit(2);
}
const W = join(process.env.SCRATCH, "f3", tag, sc);
const out = join(W, "out");
const expertDir = join(W, "expert");
mkdirSync(expertDir, { recursive: true });
const log = (line) =>
  appendFileSync(join(W, "driver.log"), `${new Date().toISOString()} ${line}\n`);
const F3 = join(repo, "packages/fsm.process/docs/from-description-to-run/formalize3/formalize.mjs");
if (!existsSync(join(W, "source.md")))
  cpSync(join(EVALS, "scenarios", sc, "source.md"), join(W, "source.md"));

const big = { encoding: "utf8", maxBuffer: 1 << 28 };
let answers;
let end;
for (;;) {
  const n = readdirSync(expertDir).filter((f) => /^r\d+-answers\.txt$/.test(f)).length + 1;
  log("formalize");
  const args = [
    F3,
    "source.md",
    "out",
    "--no-trial",
    ...(process.env.F3_ARGS?.split(" ") ?? []),
    ...(answers ? ["--answers", answers] : []),
  ];
  const r = spawnSync("node", args, { ...big, cwd: W });
  appendFileSync(join(W, "formalize.log"), r.stdout + r.stderr);
  end = /^run \S+: (\w+)\s*$/m.exec(r.stdout)?.[1];
  log(`formalize: ${end ?? `no end (${r.stderr.slice(-300)})`}`);
  if (end !== "waiting") break;
  // a round has a folder of its own: the expert's context is fresh
  const dir = join(expertDir, `r${n}`);
  mkdirSync(dir, { recursive: true });
  const questions = JSON.parse(r.stdout.slice(0, r.stdout.lastIndexOf("run ")));
  writeFileSync(join(dir, "questions.json"), JSON.stringify({ questions }, null, 1));
  cpSync(join(W, "source.md"), join(dir, "source.md"));
  const prompt = readFileSync(join(HARNESS, "expert-prompt.md"), "utf8")
    .replaceAll("{{SOURCE}}", "source.md")
    .replaceAll("{{QUESTIONS}}", "questions.json")
    .replaceAll("{{OUT}}", "answers.json");
  log(`expert ${n}`);
  const model = process.env.EXPERT_MODEL ?? "sonnet";
  const e = spawnSync(
    "claude",
    // biome-ignore format: one flag and its value a line reads no better
    ["-p", prompt, "--model", model, "--allowedTools", "Read Write", "--permission-mode", "acceptEdits", "--output-format", "json"],
    { ...big, cwd: dir, input: "", timeout: 600_000 },
  );
  writeFileSync(join(dir, "reply.json"), e.stdout);
  let given = [];
  try {
    given = JSON.parse(readFileSync(join(dir, "answers.json"), "utf8")).answers;
  } catch (x) {
    log(`expert ${n} gave no answers: ${x.message}`);
  }
  answers = join(expertDir, `r${n}-answers.txt`);
  const line = (a) => `${a.id}: (${a.kind}) ${String(a.answer).replace(/\s*\n\s*/g, " ")}\n`;
  writeFileSync(answers, given.map(line).join(""));
  log(`expert ${n}: ${given.length} answers`);
}

// metrics: every agent call of the engine's history with its own usage; the expert's time is not the machine's
const recs = [];
const walk = (d) => {
  for (const e of readdirSync(d, { withFileTypes: true })) {
    const p = join(d, e.name);
    if (e.isDirectory() && e.name !== ".git") walk(p);
    else if (e.name.endsWith(".jsonl"))
      for (const l of readFileSync(p, "utf8").split("\n"))
        try {
          recs.push(JSON.parse(l));
        } catch {
          // a blank or half-written line
        }
  }
};
walk(join(out, ".formalize/runs"));
const ms = (s) =>
  Date.parse(
    s.replace(/^(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)(\d{3})Z.*$/, "$1-$2-$3T$4:$5:$6.$7Z"),
  );
const byStamp = new Map(
  recs.filter((r) => r.type === "agent").map((r) => [`${r.stamp}${r.state}`, r]),
);
const agents = [...byStamp.values()].sort((a, b) => (a.stamp < b.stamp ? -1 : 1));
// a call begins when the run comes to its state: at the step before it, or at the run's start
const steps = recs.filter((r) => r.type === "step" || r.type === "start").map((r) => ms(r.stamp));
const begun = (a) => Math.max(...steps.filter((t) => t <= ms(a.stamp)));
const calls = agents.map((a) => ({
  state: a.state,
  visit: a.visit,
  adapter: a.adapter,
  model: a.model,
  sec: Math.round((ms(a.stamp) - begun(a)) / 1000),
  costUsd: a.usage?.costUsd ?? 0,
  outputTokens: a.usage?.outputTokens ?? 0,
}));
const llm = calls.filter((c) => c.adapter !== "code");
const metrics = {
  scenario: sc,
  tag,
  commit: readFileSync(join(repo, "COMMIT"), "utf8").trim(),
  end,
  costUsd: Math.round(llm.reduce((s, c) => s + c.costUsd, 0) * 1000) / 1000,
  machineSec: calls.reduce((s, c) => s + c.sec, 0),
  llmCalls: llm.length,
  questionRounds: readdirSync(expertDir).filter((f) => /^r\d+$/.test(f)).length,
  calls,
};
writeFileSync(join(W, "metrics.json"), `${JSON.stringify(metrics, null, 1)}\n`);

mkdirSync(to, { recursive: true });
cpSync(out, to, {
  recursive: true,
  filter: (p) => !/\/(\.formalize|\.home)(\/|$)/.test(p.slice(out.length)),
});
for (const f of ["metrics.json", "driver.log", "formalize.log"])
  cpSync(join(W, f), join(to, "logs", f));
cpSync(expertDir, join(to, "logs/expert"), { recursive: true });
const row = (c) =>
  `| ${c.state} | ${c.visit} | ${c.adapter} | ${c.sec} | ${c.costUsd.toFixed(3)} |`;
const lastText = (a) => (a.events ?? []).filter((e) => e.type === "text").at(-1)?.text ?? "";
const said = (a) =>
  `- ${a.state} ${a.visit}: ${lastText(a)
    .replace(/\s*\n\s*/g, " ")
    .slice(0, 1500)}`;
writeFileSync(
  join(to, "LOG.md"),
  `# Log

Formalize3, written by the driver from \`logs/metrics.json\` and \`logs/driver.log\`.

- End: ${end}. Cost $${metrics.costUsd}, machine time ${metrics.machineSec} s (the expert's wait not counted), ${llm.length} agent calls, ${metrics.questionRounds} question rounds (\`logs/expert/\`).

| state | visit | adapter | s | $ |
|---|---|---|---|---|
${calls.map(row).join("\n")}

## What the writer said

${agents
  .filter((a) => a.adapter !== "code")
  .map(said)
  .join("\n")}
`,
);
console.log(
  `${sc}: ${end} $${metrics.costUsd} ${metrics.machineSec}s ${llm.length} calls, ${metrics.questionRounds} rounds -> ${to}`,
);
