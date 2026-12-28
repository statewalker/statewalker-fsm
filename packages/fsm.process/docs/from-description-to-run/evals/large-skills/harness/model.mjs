// model.mjs <skill>: Formalize3 on $SCRATCH/sources/<skill>.md, the default way of writing, with its review and without
// its trial. A fresh expert answers its questions from the source. Goes on after an interruption.
import {
  appendFileSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { charge, claude, cleanEnv, FROZEN, guard, jsonLines, S, sh } from "./lib.mjs";

const OWNER =
  "You own the written process below and know how it is meant to work. Someone is turning it into an automated workflow and has questions. Answer from the text; where it is silent, as a competent practitioner would, with the smallest answer that lets the process run as the text intends. Never invent requirements.";
const skill = process.argv[2];
const W = join(S, "models", skill);
mkdirSync(join(W, "expert"), { recursive: true });
const log = (l) =>
  appendFileSync(join(W, "driver.log"), `${new Date().toISOString()} ${l}\n`);
const source = join(W, "source.md");
if (!existsSync(source)) copyFileSync(join(S, "sources", `${skill}.md`), source);

/** The own cost of every agent call in the run's history. */
function cost() {
  const seen = new Map();
  const walk = (dir) => {
    if (!existsSync(dir)) return;
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, e.name);
      if (e.isDirectory() && e.name !== ".git") walk(path);
      else if (e.name.endsWith(".jsonl"))
        for (const r of jsonLines(readFileSync(path, "utf8")))
          if (r.type === "agent") seen.set(`${path} ${r.stamp} ${r.state}`, r.usage?.costUsd ?? 0);
    }
  };
  walk(join(W, "out/.formalize/runs"));
  return [...seen.values()].reduce((s, c) => s + c, 0);
}

const before = cost();
const start = Date.now();
let answers;
let end;
let n = readdirSync(join(W, "expert")).filter((f) => f.endsWith(".txt")).length;
for (;;) {
  guard(1);
  log("formalize");
  const f3 = join(FROZEN, "docs/from-description-to-run/formalize3/formalize.mjs");
  const args = [f3, "source.md", "out", "--no-trial"];
  if (answers) args.push("--answers", answers);
  const r = await sh("node", args, { cwd: W, env: cleanEnv({ NODE_NO_WARNINGS: "1" }) });
  appendFileSync(join(W, "formalize.log"), r.out + r.err);
  end = /^run \S+: (\w+)\s*$/m.exec(r.out)?.[1];
  log(`formalize: ${end ?? `no end: ${r.err.slice(-400)}`}`);
  if (end !== "waiting") break;
  n += 1;
  const questions = r.out.slice(0, r.out.lastIndexOf("run "));
  writeFileSync(join(W, `expert/r${n}-questions.json`), questions);
  const text = readFileSync(source, "utf8");
  const prompt = `${OWNER}\n\n# The process\n\n${text}\n\n# The questions\n\n${questions}\n\nReply with one line per question and nothing else: \`<id>: <answer>\`.`;
  const e = await claude(prompt, { model: "sonnet", cwd: join(W, "expert"), tools: ["Read"] });
  charge(`model ${skill}: expert`, e.usd);
  answers = join(W, `expert/r${n}-answers.txt`);
  writeFileSync(answers, `${e.end?.result ?? ""}\n`);
  log(`expert ${n}: $${e.usd}`);
}
charge(`model ${skill}`, cost() - before);
const m = {
  skill,
  end,
  costUsd: Math.round(cost() * 1000) / 1000,
  wallSec: Math.round((Date.now() - start) / 1000),
  questionRounds: n,
};
writeFileSync(join(W, "metrics.json"), `${JSON.stringify(m)}\n`);
log(JSON.stringify(m));
