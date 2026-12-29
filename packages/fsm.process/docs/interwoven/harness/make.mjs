#!/usr/bin/env node
import { randomUUID } from "node:crypto";
// make.mjs <process>/<design>-<n> …: the makers, two at a time. Designs: handlers, scripts, facts, stage; scripts+ and the
// like get the analysis of stage-1 too. Names that begin with small- are made by the small tier. What is finished is kept in made/, and a second call goes on where it stopped.
import { copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { build } from "esbuild";
import { analysis } from "./analysis.mjs";
import { claude, pool, WORK } from "./claude.mjs";
import { RUNTIMES } from "./runtimes.mjs";

const root = join(import.meta.dirname, "..");
const read = (...f) => readFileSync(join(root, ...f), "utf8");
export const TOOLS = (form) => [
  "--tools",
  "Read,Write,Edit,Bash",
  "--allowedTools",
  `Read,Write,Edit,Bash(node try.mjs:*)${form === "stage" ? ",Bash(node check.mjs:*)" : ""}`,
  "--disallowedTools",
  `Read(//home/**),Read(//root/**)`,
];
/** In the assembly nothing is said of reports out of order, so its kit does not claim it (MEASURES.md, change 6). */
const common = (process) =>
  process === "assembly"
    ? read("kit", "COMMON.md").replace(
        "The same thing may be reported twice, late, or in another order than it happened.",
        "The same thing may be reported twice, or late.",
      )
    : read("kit", "COMMON.md");
export async function folder(process, form, dir, { changed } = {}) {
  mkdirSync(join(dir, "examples"), { recursive: true });
  const P = join(root, "processes", process);
  copyFileSync(join(P, "source.md"), join(dir, "source.md"));
  const events = JSON.parse(readFileSync(join(P, "events.json"), "utf8"));
  const operations = JSON.parse(readFileSync(join(P, "operations.json"), "utf8"));
  if (changed) {
    const c = JSON.parse(readFileSync(join(P, "change.json"), "utf8"));
    Object.assign(events, c.events);
    for (const [k, v] of Object.entries(c.operations)) operations[k].says += v;
    copyFileSync(join(P, "change.md"), join(dir, "change.md"));
  }
  const lines = (o) =>
    `{\n${Object.entries(o)
      .map(([k, v]) => ` ${JSON.stringify(k)}: ${JSON.stringify(v)}`)
      .join(",\n")}\n}\n`;
  writeFileSync(join(dir, "events.json"), lines(events));
  writeFileSync(join(dir, "operations.json"), lines(operations));
  writeFileSync(join(dir, "KIT.md"), `${common(process)}\n${read("kit", `${form}.md`)}`);
  cpSync(join(P, "examples"), join(dir, "examples"), { recursive: true });
  const world = {
    name: "world",
    setup: (b) => b.onResolve({ filter: /play-world/ }, () => ({ path: join(P, "world.mjs") })),
  };
  for (const f of ["try", ...(form === "stage" ? ["check"] : [])])
    await build({
      entryPoints: [join(root, "harness", `${f}.mjs`)],
      outfile: join(dir, `${f}.mjs`),
      bundle: true,
      platform: "node",
      format: "esm",
      plugins: [world],
      logLevel: "error",
    });
}
const FILES = {
  handlers: "`handlers.mjs`",
  scripts: "`scripts.mjs`",
  facts: "`rules.mjs`",
  stage: "`play.json` and `scenes.mjs`",
};
const LIVE =
  "It will run in production with nobody watching: the same thing is reported twice, late or in the wrong order, calls fail, the machine stops in the middle, and many cases go on at the same time.";
const WRITE = (form, plus) =>
  `Write ${FILES[form]}: the program that runs the process described in \`source.md\`. Read \`KIT.md\` first, then \`source.md\`${plus ? ", `analysis.md` (an analysis of the same process: who takes part, the storylines in it, and the scenes in which they meet; where it and the source differ, the source holds)" : ""}, \`events.json\` and \`operations.json\`. ${LIVE} Do what the description asks, all of it, and nothing it does not ask. Try it with \`node try.mjs\` in the ways that matter, with scenarios of your own, and mend it until it is right. The files here are all you need.`;
const PLAN = `Analyse the process described in \`source.md\` and write \`play.json\`. Read \`KIT.md\` first, then \`source.md\`, \`events.json\` and \`operations.json\`. ${LIVE}

Work in this order:
1. **Roles**: who and what takes part, what they want, decide and by which rule, and never do.
2. **Storylines**: the life of each aspect on its own, from its first state to where it rests, with its own refusals, repeats and clocks, without looking at the others. Keep them coarse.
3. **Scenes**: the moments in which several storylines are looked at or moved together: who is on stage, the cue, every way it can end, its goal and its acceptance criteria. Every event has a scene, and every sentence of the source is in a storyline, a scene or \`never\`.
4. **Contracts**: what a scene needs of each storyline is in \`when\`, what it does to it in \`moves\`. Nothing else passes between them.

Run \`node check.mjs\` and mend until it prints \`play: ok\`: each finding is a situation nobody has thought of. Think what the source wants there; do not hide it in an \`else\`. Judge each note too. What the source leaves open and changes what happens goes into \`play.json\` as \`questions\`: \`[{ "question", "default" }]\`, built on the default. Write no code yet.`;
const INSIDE = `Now write \`scenes.mjs\`: the inside of each scene, one after another, each held to its contract, with the others as black boxes. When a scene shows that \`play.json\` is wrong, mend it there, and keep \`node check.mjs\` at \`play: ok\`. Try it with \`node try.mjs\` in the ways that matter, with scenarios of your own, and mend it until it is right.`;
export const THREADS = {
  roles:
    "each **role** in turn, a person or an outside system: everything it says or does, in every order and also twice or late, and what must come back to it",
  storylines:
    "each **storyline** in turn, from its beginning to each of its rests: in every state, what every scene does to it, and what the other storylines must learn of it",
  limits:
    "each **limit, date, count and exception** of the source: what happens before it, after it, exactly once or again, and what is left over when it ends something",
};
const REVIEW = (
  thread,
  files,
) => `You read a program you did not write. \`source.md\` is what its owner wants. The program is a play of storylines (small state machines) and scenes in which they meet, in the form described by \`KIT.md\`. Follow ${thread}. Look for what will go wrong: something the source asks that does not happen, something that happens and should not, or happens twice. Judge by the source alone; what it leaves open is no fault. List all faults at once, the gravest first, each with the words of the source, the course of events that shows it, and the place. No style, no praise. An empty list is a good answer.

${files}`;
export async function make(name) {
  const [proc, id] = name.split("/");
  const [kind] = id.split(/-(?=\d+$)/);
  const form = kind.replace("+", "").replace("small-", "");
  const tier = kind.startsWith("small-") ? "small" : "normal";
  const out = join(root, "made", proc, id);
  if (existsSync(join(out, "made.json"))) return console.log(`${name}: is made`);
  const dir = join(WORK, "make", proc, id.replace("+", "p"));
  const stateFile = join(WORK, "make", proc, `${id.replace("+", "p")}.state.json`);
  let s = existsSync(stateFile)
    ? JSON.parse(readFileSync(stateFile, "utf8"))
    : { done: {}, usd: 0, sec: 0, total: 0 };
  const save = () => writeFileSync(stateFile, JSON.stringify(s, null, 1));
  if (!existsSync(dir)) await folder(proc, form, dir);
  if (kind.endsWith("+"))
    writeFileSync(
      join(dir, "analysis.md"),
      analysis(JSON.parse(read("made", proc, "stage-1", "play.json"))),
    );
  const talk = async (step, prompt, budget) => {
    if (s.done[step]) return;
    const args = [
      ...TOOLS(form),
      ...(s.session ? ["--resume", s.session] : ["--session-id", randomUUID()]),
    ];
    const r = await claude(`make ${name} ${step}`, prompt, {
      tier,
      cwd: dir,
      args,
      budget,
      before: s.session ? s.total : 0,
    });
    s = {
      ...s,
      session: r.session,
      total: r.total,
      usd: s.usd + r.usd,
      sec: s.sec + r.sec,
      done: { ...s.done, [step]: { usd: r.usd, sec: r.sec, turns: r.turns, says: r.text } },
    };
    save();
    console.log(`${name} ${step}: $${r.usd.toFixed(2)}, ${r.sec} s, ${r.turns} turns`);
  };
  if (form !== "stage") await talk("write", WRITE(form, kind.endsWith("+")), 2.5);
  else {
    await talk("plan", PLAN, 2);
    cpSync(join(dir, "play.json"), join(WORK, "make", proc, `${id}.plan.json`));
    await talk("inside", INSIDE, 2);
    if (!s.review) {
      // as it was before the review, to see what the review is worth
      cpSync(dir, `${dir}.before-review`, { recursive: true });
      const files = [
        "source.md",
        "KIT.md",
        "events.json",
        "operations.json",
        "play.json",
        "scenes.mjs",
      ]
        .map((f) => `--- ${f}\n${readFileSync(join(dir, f), "utf8")}`)
        .join("\n\n");
      const { ask, arr, obj, text } = await import("./claude.mjs");
      const found = await Promise.all(
        Object.entries(THREADS).map(([k, t]) =>
          ask(
            `review ${name} ${k}`,
            REVIEW(t, files),
            obj({
              faults: arr(
                obj({ grave: { type: "boolean" }, source: text, course: text, place: text }),
              ),
            }),
            { tier },
          ),
        ),
      );
      s.review = found.flatMap((f, i) =>
        f.value.faults.map((x) => ({ by: Object.keys(THREADS)[i], ...x })),
      );
      s.usd += found.reduce((a, f) => a + f.usd, 0);
      s.sec += Math.max(...found.map((f) => f.sec));
      save();
      console.log(`${name} review: ${s.review.length} findings`);
    }
    writeFileSync(join(dir, "review.json"), JSON.stringify(s.review, null, 1));
    await talk(
      "mend",
      "Three readers who did not write it have read your play against the source. `review.json` holds all they found, each following one kind of thread; some of it is said twice, and some may be wrong. Judge each by the source, try it with `node try.mjs` where you doubt it, and mend what is right, at its cause. Keep `node check.mjs` at `play: ok`. End with one line for each finding: mended, or why not.",
      2,
    );
  }
  mkdirSync(out, { recursive: true });
  const f = RUNTIMES[form];
  for (const x of [f.file, f.more].filter(Boolean)) copyFileSync(join(dir, x), join(out, x));
  if (s.review) writeFileSync(join(out, "review.json"), JSON.stringify(s.review, null, 1));
  const lines = [f.file, f.more]
    .filter(Boolean)
    .reduce((a, x) => a + readFileSync(join(out, x), "utf8").split("\n").length, 0);
  writeFileSync(
    join(out, "made.json"),
    JSON.stringify(
      {
        usd: Math.round(s.usd * 100) / 100,
        sec: s.sec,
        lines,
        steps: s.done,
      },
      null,
      1,
    ),
  );
  console.log(`${name}: made, $${s.usd.toFixed(2)}, ${s.sec} s, ${lines} lines`);
}
if (process.argv[1] === import.meta.filename) await pool(process.argv.slice(2), 2, make);
