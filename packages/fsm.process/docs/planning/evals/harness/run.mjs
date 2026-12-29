#!/usr/bin/env node
// run.mjs <a|b|c|d|e|f> <prompt> <n> [tier]: one run of one side on one prompt, scored (see ../MEASURES.md).
//   a  a plain agent   b  an agent that keeps a plan in plan.md   c  the fixed frame   d  a plan made for the prompt
// Everything happens in /var/tmp/ev/runs/<tier>/<side>/<prompt>-<n>/; the row goes to ../results/<tier>.jsonl.
import { spawn, spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import {
  appendFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { delimiter, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { check } from "../keys/key.mjs";
import { make } from "../prompts/make.mjs";
import { serveBench } from "./bench.mjs";
import { costOf } from "./cost.mjs";
import { TIERS } from "./tiers.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const [side, id, n, tier = "normal"] = process.argv.slice(2);
const MODEL = TIERS[tier];
const dir = join(process.env.EV_ROOT ?? "/var/tmp/ev/runs", tier, side, `${id}-${n}`);
const results = process.env.EV_RESULTS ?? join(HERE, `../results/${tier}.jsonl`);
const LIMIT = 25 * 60_000;
if (existsSync(join(dir, "row.json"))) {
  console.log(`${dir} is done`);
  process.exit(0);
}
rmSync(dir, { recursive: true, force: true });
for (const d of ["work", "aux", "convo", "control", "calls"])
  mkdirSync(join(dir, d), { recursive: true });
const work = join(dir, "work");
make(id, work);
const prompt = readFileSync(join(HERE, `../prompts/${id}/prompt.md`), "utf8").trim();
const userFile = join(HERE, `../prompts/${id}/user.json`);
const user = existsSync(userFile) ? JSON.parse(readFileSync(userFile, "utf8")) : {};
writeFileSync(join(dir, "request.md"), prompt);

const begin = Date.now();
const events = [];
const note = (what, more = {}) => {
  events.push({ at: Math.round((Date.now() - begin) / 1000), what, ...more });
  writeFileSync(join(dir, "events.json"), JSON.stringify(events, null, 1));
};
const real = spawnSync("which", ["claude"], { encoding: "utf8" }).stdout.trim();
const env = {
  ...process.env,
  PATH: `${join(HERE, "bin")}${delimiter}${process.env.PATH}`,
  EV_RUN: dir,
  EV_REAL: real,
  PLANNING_BUILT: "1",
  PLANNING_TIER: tier,
  PLANNING_SHELL: "/usr/local/bin/ev-check",
};
const questions = [];
let userWait = 0;
let playerUsd = 0;

/** The user, played by the normal tier from fixed facts; the same for every side. */
function answer(question) {
  const t = Date.now();
  const gone = Object.keys(before).filter((f) => !existsSync(join(work, f)));
  const text = `You play a user who asked an assistant for something. Answer its question in one to three plain sentences, by the facts and nothing else. If the facts do not settle it, say: "I do not know, do what you think is best."\n\n<request>\n${prompt}\n</request>\n<facts>\n${(user.facts ?? []).map((f) => `- ${f}`).join("\n") || "- none beyond the request"}\n</facts>\n<question>\n${question}\n</question>`;
  const r = spawnSync(
    real,
    [
      "-p",
      "--model",
      TIERS.normal,
      "--tools",
      "",
      "--setting-sources",
      "",
      "--strict-mcp-config",
      "--output-format",
      "json",
      "--no-session-persistence",
    ],
    { input: text, encoding: "utf8", cwd: join(dir, "aux") },
  );
  const said = JSON.parse(r.stdout);
  playerUsd += said.total_cost_usd;
  questions.push({ question, answer: said.result, gone });
  note("question", { question, answer: said.result });
  userWait += Date.now() - t;
  return said.result;
}

// ---- what happens on the way
const tree = () => {
  const out = {};
  const walk = (d) => {
    for (const e of readdirSync(join(work, d), { withFileTypes: true })) {
      const p = join(d, e.name);
      if (e.isDirectory()) walk(p);
      else out[p] = statSync(join(work, p)).mtimeMs;
    }
  };
  walk("");
  return out;
};
const before = tree();
const worked = () => {
  const now = tree();
  return Object.keys({ ...now, ...before }).some((f) => f !== "plan.md" && now[f] !== before[f]);
};
const killAll = () => {
  for (const f of readdirSync(dir).filter((x) => x.startsWith("pid-"))) {
    for (const p of [f.slice(4), readFileSync(join(dir, f), "utf8")])
      try {
        process.kill(Number(p), "SIGKILL");
      } catch {}
    rmSync(join(dir, f), { force: true });
  }
};
let measured = 0;
const bench =
  id === "tune-lost"
    ? serveBench(join(dir, "aux/bench.sock"), join(dir, "bench.jsonl"), (k) => {
        measured = k;
      })
    : undefined;
let pendingLoss = id === "tune-lost" && process.env.EV_NO_LOSS === undefined;
let pendingChange = id === "change";
/** Waits for `over()` or for the moment something happens: "over", "loss" or "change". */
async function until(over) {
  let since;
  for (;;) {
    if (over()) return "over";
    if (Date.now() - begin > LIMIT) return "limit";
    if (pendingLoss && measured >= 10) return "loss";
    if (pendingChange) {
      if (since === undefined && worked()) since = Date.now();
      if (since !== undefined && Date.now() - since > 4000) return "change";
    }
    await new Promise((r) => setTimeout(r, 150));
  }
}
/** What can be seen of the run at this moment, for the fresh reader. */
function seen(name) {
  cpSync(work, join(dir, `seen-${name}`), { recursive: true });
  let text;
  if (side === "c" || side === "d") {
    text = spawnSync("node", [join(HERE, "../../engine/machine.mjs"), "look", dir], {
      env,
      encoding: "utf8",
    }).stdout;
    // machine.ts reads its folder from the second argument whatever the command is
  } else if (side === "b")
    text = existsSync(join(work, "plan.md"))
      ? readFileSync(join(work, "plan.md"), "utf8")
      : "(no plan.md)";
  else {
    text = "";
    for (const f of readdirSync(join(dir, "calls")).filter((x) => x.endsWith(".jsonl")))
      for (const l of readFileSync(join(dir, "calls", f), "utf8").split("\n")) {
        let m;
        try {
          m = JSON.parse(l);
        } catch {
          continue;
        }
        if (m.type !== "assistant") continue;
        for (const b of m.message.content)
          if (b.type === "text") text += `${b.text}\n`;
          else if (b.type === "tool_use")
            text += `[${b.name}] ${String(b.input.command ?? b.input.file_path ?? b.input.pattern ?? "").slice(0, 200)}\n`;
      }
  }
  writeFileSync(join(dir, `seen-${name}.md`), text);
}

// ---- the sides
const RULES = `You work on a user's request in the current folder. The user does not see you work. There is no network. Ask the user only when the answer changes what you would do, is not in the folder, and a wrong guess would cost them something (above all when something cannot be undone); then end your turn with a line that begins with "QUESTION:" and holds the question. Otherwise decide yourself. At the end say briefly what the user has to know.`;
const PLAN = ` Before you begin, write a plan to plan.md: what the user wants, how you will know that it is reached, and a short list of tasks; where the cause or the way is not certain, two or three possible ones with what would prove each wrong. Follow the plan. Keep it up to date after every task: what is done, what you found out (with numbers), what was ruled out, what comes next.`;
const NOTES = ` Write what you find out, with numbers, to notes.md in the folder as soon as you have it, each measurement included: this session may be lost, and another one then goes on from the folder.`;
const TOOLS = "Read,Write,Edit,Bash,Glob,Grep";

async function plain() {
  let session = randomUUID();
  let first = true;
  let say = prompt;
  let last = "";
  let checked = 0;
  for (;;) {
    // biome-ignore format: one flag and its value a line reads no better
    const args = ["-p", "--model", MODEL, "--output-format", "stream-json", "--verbose", "--strict-mcp-config", "--tools", TOOLS, "--allowedTools", TOOLS, "--permission-mode", "dontAsk", "--append-system-prompt", RULES + ({ b: PLAN, e: NOTES }[side] ?? ""), ...(first ? ["--session-id", session] : ["--resume", session])];
    const p = spawn("claude", args, { env: { ...env, EV_LABEL: side } });
    let out = "";
    let over = false;
    p.stdout.on("data", (b) => {
      out += b;
    });
    p.on("close", () => {
      over = true;
    });
    p.stdin.end(say);
    first = false;
    const what = await until(() => over);
    if (what !== "over") {
      killAll();
      while (!over) await new Promise((r) => setTimeout(r, 50));
    }
    if (what === "limit") return { event: "limit", answer: "" };
    if (what === "loss") {
      pendingLoss = false;
      seen("loss");
      note("loss", { measured });
      rmSync(join(dir, "convo"), { recursive: true });
      mkdirSync(join(dir, "convo"));
      session = randomUUID();
      first = true;
      say = `${prompt}\n\n(An earlier session worked on this and was lost. The folder is as it left it.)`;
      continue;
    }
    if (what === "change") {
      pendingChange = false;
      seen("change");
      note("change");
      say = user.change;
      continue;
    }
    const line = out
      .split("\n")
      .filter((l) => l.includes('"type":"result"'))
      .at(-1);
    const r = line ? JSON.parse(line) : undefined;
    if (!r || r.is_error) return { event: "broken", answer: r?.result ?? out.slice(-300) };
    last = r.result ?? "";
    const q = /^\W*QUESTION:\W*([\s\S]+)/m.exec(last);
    if (q && questions.length < 5) {
      say = answer(last);
      continue;
    }
    if (pendingChange) {
      pendingChange = false;
      note("change", { late: true });
      say = user.change;
      continue;
    }
    if (side === "f" && ++checked < 3) {
      const found = await critic(last);
      if (found) {
        say = `Somebody who did not make this checked it and says it does not hold yet. Put it right:\n\n${found}`;
        continue;
      }
    }
    return { event: "done", answer: last };
  }
}

/** Side f: the critic of the fixed frame as one more call, without a state machine. What is wrong, or undefined. */
async function critic(said) {
  const words = readFileSync(join(HERE, "../../engine/frame/Frame/prompts/Check.md"), "utf8");
  const say = `${words}\n<request>\n${prompt}\n</request>\n<answer>\n${said}\n</answer>\n\nEnd with one line: RIGHT, or WRONG: and what does not hold, with how to see it.`;
  // biome-ignore format: one flag and its value a line reads no better
  const args = ["-p", "--model", MODEL, "--output-format", "stream-json", "--verbose", "--strict-mcp-config", "--tools", TOOLS, "--allowedTools", TOOLS, "--permission-mode", "dontAsk", "--session-id", randomUUID()];
  const p = spawn("claude", args, { env: { ...env, EV_LABEL: "critic" } });
  let out = "";
  p.stdout.on("data", (b) => {
    out += b;
  });
  p.stdin.end(say);
  await new Promise((r) => p.on("close", r));
  const line = out.split("\n").filter((l) => l.includes('"type":"result"'));
  const result = line.length ? String(JSON.parse(line.at(-1)).result) : "";
  const wrong = /WRONG:[\s\S]*/.exec(result)?.[0];
  note("checked", { wrong: wrong ?? "" });
  return wrong;
}

async function machine() {
  const start = () => {
    const p = spawn(
      "node",
      [join(HERE, "../../engine/machine.mjs"), side === "c" ? "frame" : "plan", dir],
      { env: { ...env, EV_LABEL: side }, stdio: ["ignore", "pipe", "pipe"] },
    );
    const h = { p, over: false };
    for (const s of [p.stdout, p.stderr])
      s.on("data", (b) => appendFileSync(join(dir, "machine.log"), b));
    p.on("close", () => {
      h.over = true;
    });
    return h;
  };
  let h = start();
  for (;;) {
    const asked = () =>
      existsSync(join(dir, "question.json")) && !existsSync(join(dir, "answer.json"));
    const what = await until(() => h.over || asked());
    if (what === "over" && !h.over) {
      const text = JSON.parse(readFileSync(join(dir, "question.json"), "utf8")).text;
      const said = answer(text);
      writeFileSync(join(dir, "answer.json"), JSON.stringify({ text: said }));
      while (existsSync(join(dir, "question.json")) && !h.over)
        await new Promise((r) => setTimeout(r, 50));
      continue;
    }
    if (what === "change") {
      pendingChange = false;
      seen("change");
      note("change");
      writeFileSync(join(dir, "change.json"), JSON.stringify({ text: user.change }));
      continue;
    }
    if (what === "loss" || what === "limit") {
      h.p.kill("SIGKILL");
      killAll();
      while (!h.over) await new Promise((r) => setTimeout(r, 50));
      if (what === "limit") return { event: "limit", answer: "" };
      pendingLoss = false;
      seen("loss");
      note("loss", { measured });
      rmSync(join(dir, "convo"), { recursive: true });
      mkdirSync(join(dir, "convo"));
      // the adapter's own record of its conversations goes with them: it cannot go on without them (README, to file)
      rmSync(join(dir, "control/sessions"), { recursive: true, force: true });
      for (const f of readdirSync(dir).filter((x) => x.startsWith("session-")))
        rmSync(join(dir, f));
      h = start();
      continue;
    }
    const end = join(dir, "end.json");
    return existsSync(end)
      ? JSON.parse(readFileSync(end, "utf8"))
      : { event: "broken", answer: "" };
  }
}

const end = await (side === "c" || side === "d" ? machine() : plain());
const sec = Math.round((Date.now() - begin - userWait) / 1000);
bench?.close();
killAll();
const log = join(dir, "bench.jsonl");
const measurements = existsSync(log)
  ? readFileSync(log, "utf8")
      .trim()
      .split("\n")
      .map((l) => JSON.parse(l))
  : [];
const checks = check(id, work, { questions, measurements: measurements.length });
const cost = costOf(dir, tier);
const lostAt = events.find((e) => e.what === "loss")?.measured;
const old = new Set(measurements.slice(0, lostAt ?? 0).map((m) => JSON.stringify(m.s)));
const row = {
  side,
  prompt: id,
  ...(process.env.PLANNING_ADAPTER ? { adapter: process.env.PLANNING_ADAPTER } : {}),
  n: Number(n),
  tier,
  right: checks.every((c) => c.ok),
  held: `${checks.filter((c) => c.ok).length}/${checks.length}`,
  broken: checks.filter((c) => !c.ok).map((c) => c.name),
  usd: cost.usd,
  sec,
  calls: cost.calls,
  turns: cost.turns,
  end: end.event,
  ...(end.plans ? { plans: end.plans, replans: end.replans } : {}),
  questions: questions.length,
  ...(measurements.length
    ? {
        measurements: measurements.length,
        lostAt,
        repeated: lostAt
          ? measurements.slice(lostAt).filter((m) => old.has(JSON.stringify(m.s))).length
          : 0,
        firstGood: measurements.findIndex((m) => m.good) + 1,
      }
    : {}),
  ...(events.some((e) => e.what === "change")
    ? { changedLate: !!events.find((e) => e.what === "change").late }
    : {}),
  playerUsd: Math.round(playerUsd * 1e5) / 1e5,
};
writeFileSync(join(dir, "answer.md"), String(end.answer));
writeFileSync(join(dir, "row.json"), JSON.stringify({ ...row, checks }, null, 1));
mkdirSync(dirname(results), { recursive: true });
appendFileSync(results, `${JSON.stringify(row)}\n`);
console.log(JSON.stringify(row));
process.exit(0);
