// run.mjs <flat|machine> <skill> <case> <rep>: one evaluated run in $SCRATCH/runs/<case>/<side>-<rep>/.
// work/ is the folder the agents get: the case's material, and the skill's files in work/skill/ (machine) or
// work/.claude/skills/<skill>/ (flat). A finished run (metrics.json) is not run again; an unfinished one stops with a
// message, and is started again under another name only after its folder was looked at.
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { charge, claude, cleanEnv, EXPERT, FROZEN, fail, guard, jsonLines, LARGE, MODEL, S, sh } from "./lib.mjs";

const [side, skill, kase, rep = "1"] = process.argv.slice(2);
if (!kase || !["flat", "machine"].includes(side)) fail("usage: run.mjs <flat|machine> <skill> <case> <rep>");
const LIMIT = { ms: 40 * 60_000, usd: 4 };
const W = join(S, "runs", kase, `${side}-${rep}`);
if (existsSync(join(W, "metrics.json"))) fail(`${W} is done`);
if (existsSync(W)) fail(`${W} exists and is not finished: look at it first`);
guard(2);
const work = join(W, "work");
mkdirSync(join(W, "expert"), { recursive: true });
cpSync(join(S, "material", kase), work, { recursive: true, verbatimSymlinks: true });
// NOTE: a sentence added to the request, for a diagnostic run only (its number says so)
const request = readFileSync(join(LARGE, skill, "cases", kase, "request.md"), "utf8").trim() + (process.env.NOTE ? `\n\n${process.env.NOTE}` : "");
const start = Date.now();
let expertUsd = 0;
let expertMs = 0;

async function askExpert(question) {
  const t = Date.now();
  const e = await claude(
    `${EXPERT}\n\n# The request\n\n${request}\n\n# What you are asked\n\n${question}`,
    { model: MODEL, cwd: join(W, "expert"), tools: ["Read"], timeout: 300_000 },
  );
  expertUsd += e.usd;
  expertMs += Date.now() - t;
  const n = readdirSync(join(W, "expert")).length;
  writeFileSync(join(W, "expert", `${n}.md`), `# Asked\n\n${question}\n\n# Answered\n\n${e.end?.result}\n`);
  return e.end?.result ?? "";
}

let out;
if (side === "flat") {
  cpSync(join(S, "skills", skill), join(work, ".claude/skills", skill), { recursive: true, verbatimSymlinks: true });
  const prompt = `Use the \`${skill}\` skill for the request below, and follow it as it is meant to be followed.

The material the request names is in the current folder; write the files it asks for there. Work offline: use no network. ${skill === "statistical-analysis" ? "The skill's Python packages are installed: run `python`. " : ""}I can be asked when a step of the skill needs me: end your turn with a line that starts with \`QUESTION:\`. Otherwise finish the work in this turn.

# The request

${request}`;
  const tools = ["Skill", "Read", "Write", "Edit", "Glob", "Grep", "Bash", "Agent", "TaskCreate", "TaskUpdate", "TaskList", "TaskGet"];
  let turn = await claude(prompt, { model: MODEL, cwd: work, tools, budget: LIMIT.usd, timeout: LIMIT.ms });
  let log = turn.out;
  for (let q = 0; q < 3; q++) {
    const question = /^\W*QUESTION:([\s\S]*)$/m.exec(turn.end?.result ?? "")?.[1];
    if (!question || !turn.session) break;
    const answer = await askExpert(turn.end.result);
    turn = await claude(answer, { model: MODEL, cwd: work, tools, resume: turn.session, budget: LIMIT.usd, timeout: LIMIT.ms });
    log += turn.out;
  }
  writeFileSync(join(W, "events.jsonl"), log);
  out = { end: turn.late ? "timeout" : (turn.end?.subtype ?? `exit ${turn.code}`), usd: turn.usd, calls: 1, err: turn.err.slice(-500) };
} else {
  cpSync(join(S, "skills", skill), join(work, "skill"), { recursive: true, verbatimSymlinks: true });
  const library = join(S, "models", skill, "out/processes");
  const home = join(W, "home");
  const cli = join(FROZEN, "scripts/cli.mjs");
  const root = JSON.parse(readFileSync(join(S, "models", skill, "root.json"), "utf8"));
  const env = cleanEnv({ NODE_NO_WARNINGS: "1" });
  const agent = ["--agent", "claude", "--home", home];
  for (const t of ["edge", "small", "normal", "big"]) agent.push("--tier", `${t}=${MODEL}`);
  const run = async (args) => {
    const left = LIMIT.ms - (Date.now() - start - expertMs);
    const r = await sh("node", [cli, ...args], { cwd: W, env, timeout: Math.max(1000, left) });
    writeFileSync(join(W, `cli-${readdirSync(W).filter((f) => f.startsWith("cli-")).length}.txt`), r.out + r.err);
    return r;
  };
  const built = await run(["build", library, "--home", home]);
  if (built.code) fail(built.out + built.err);
  const params = { ...root.extra, [root.request]: request, [root.folder]: work };
  let r = await run(["start", root.process, "--params", JSON.stringify(params), ...agent]);
  const id = /^run ([0-9a-f-]{36})/m.exec(r.out)?.[1];
  for (let q = 0; q < 12; q++) {
    const box = /^┌─ (\S+)[\s\S]*?^└─.*$/m.exec(r.out);
    if (r.late || !/^run [0-9a-f-]+: waiting/m.test(r.out) || !box) break;
    let note = "";
    for (let t = 0; t < 3; t++) {
      const reply = await askExpert(
        `${box[0]}\n${note}\nReply with one JSON object and nothing else: \`{"value": {"<field>": <value>, …}}\` with the form's fields, or \`{"decline": "<reason>"}\`.`,
      );
      let a;
      try {
        a = JSON.parse(reply.slice(reply.indexOf("{"), reply.lastIndexOf("}") + 1));
      } catch {
        note = "Your last reply was not JSON.";
        continue;
      }
      const given = a.decline ? ["--decline", a.decline] : ["--value", JSON.stringify(a.value ?? {})];
      r = await run(["answer", id, box[1], ...given, ...agent]);
      if (!/^refused:/m.test(r.out + r.err)) break;
      note = `Your last answer was refused: ${/^refused:.*$/m.exec(r.out + r.err)[0]}`;
    }
  }
  const calls = new Map();
  const walk = (dir) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, e.name);
      if (e.isDirectory() && e.name !== ".git") walk(path);
      else if (e.name.endsWith(".jsonl"))
        for (const c of jsonLines(readFileSync(path, "utf8")))
          if (c.type === "agent") calls.set(`${path} ${c.stamp} ${c.state}`, { path: path.slice(home.length), ...c });
    }
  };
  if (existsSync(join(home, "runs"))) walk(join(home, "runs"));
  const all = [...calls.values()].sort((a, b) => (a.stamp < b.stamp ? -1 : 1));
  writeFileSync(join(W, "events.jsonl"), all.map((c) => `${JSON.stringify(c)}\n`).join(""));
  out = {
    end: r.late ? "timeout" : (/^run [0-9a-f-]+: (.*)$/m.exec(r.out)?.[1] ?? `exit ${r.code}`),
    usd: all.reduce((s, c) => s + (c.usage?.costUsd ?? 0), 0),
    calls: all.length,
    route: all.map((c) => `${c.state}${c.visit > 1 ? `#${c.visit}` : ""}`),
    err: r.err.slice(-500),
  };
}
charge(`run ${side} ${kase} ${rep}`, out.usd);
charge(`run ${side} ${kase} ${rep}: expert`, expertUsd);
const metrics = {
  side, skill, case: kase, rep, model: MODEL, ...out,
  usd: Math.round(out.usd * 1000) / 1000,
  expertUsd: Math.round(expertUsd * 1000) / 1000,
  questions: readdirSync(join(W, "expert")).filter((f) => f.endsWith(".md")).length,
  sec: Math.round((Date.now() - start - expertMs) / 1000),
};
writeFileSync(join(W, "metrics.json"), `${JSON.stringify(metrics, null, 1)}\n`);
console.log(JSON.stringify(metrics));
