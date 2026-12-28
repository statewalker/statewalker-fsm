#!/usr/bin/env node
// grill.mjs <scenario> <dir>: a grilling session on a written process before anything is formalized. One agent asks in
// rounds (Matt Pocock's grilling: the frontier of the design tree, each question with a recommended answer); another
// plays the owner, from a vision of the process it wrote before it heard a question. Neither sees expectations.md.
//   <dir>/vision.md  the owner's vision      <dir>/ground.md  what the two settled: the ground every strategy starts from
//   <dir>/talk.md    the session             <dir>/row.json   what it cost: the interviewer, and the owner apart
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const [scenario, to] = process.argv.slice(2);
const dir = resolve(to);
// SHORT=1: at most twelve questions in two rounds, only those that change where a run goes; the rest is left out of scope
const SHORT = !!process.env.SHORT;
const ROUNDS = SHORT ? 2 : 5;
const source = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), "../scenarios", scenario, "source.md"),
  "utf8",
);
mkdirSync(dir, { recursive: true });
const text = { type: "string" };
const obj = (properties, required = Object.keys(properties)) => ({
  type: "object",
  properties,
  required,
  additionalProperties: false,
});
const list = (items) => ({ type: "array", items });

const totals = {};
const own = {};
/** One turn of a conversation that goes on: its answer, and what the turn itself cost. */
const turn = (who, { model, effort, tools = "", schema }, prompt) =>
  new Promise((done, fail) => {
    const t = Date.now();
    own[who] ??= { cwd: mkdtempSync(join(tmpdir(), "grill-")), cost: 0, sec: 0, turns: 0 };
    const o = own[who];
    // biome-ignore format: one flag and its value a line reads no better
    const c = spawn("claude", ["-p", "--model", model, "--effort", effort, "--tools", tools, "--allowedTools", tools, "--permission-mode", "dontAsk", "--strict-mcp-config", "--json-schema", JSON.stringify(schema), "--output-format", "json", ...(o.id ? ["--resume", o.id] : [])], { cwd: o.cwd });
    let said = "";
    c.stdout.on("data", (b) => {
      said += b;
    });
    c.on("close", () => {
      try {
        const r = [JSON.parse(said)].flat().find((x) => x.type === "result");
        const before = totals[who] ?? 0;
        o.cost += r.total_cost_usd >= before ? r.total_cost_usd - before : r.total_cost_usd;
        totals[who] = r.total_cost_usd;
        o.sec += Math.round((Date.now() - t) / 1000);
        o.turns++;
        o.id = r.session_id;
        done(r.structured_output ?? JSON.parse(r.result));
      } catch (e) {
        fail(new Error(`${who}: ${e.message} ${said.slice(-300)}`));
      }
    });
    c.stdin.end(prompt);
  });

// ------------------------------------------------------------------------------------------------ the owner
const owner = { model: "opus", effort: "medium", tools: "WebSearch,WebFetch" };
const VISION = `You own the written process below: you run it every week and know how it is meant to work. Before anyone asks you about it, write down your full vision of it, for yourself.

Where the text speaks, it holds. Where it is silent, say how it is in fact done: what a competent owner of such a process would have settled (look up the common practice on the web where you are not sure; at most four searches). Add nothing the process does not need.

- \`vision\`: a text of 400 to 900 words: why the process exists, who takes part and how each behaves, the things it handles and the states they go through, the stages with what each needs, gives and must meet, what passes between people, what it produces, how it ends, and what happens when someone refuses, stays silent, asks again or makes a mistake.
- \`facts\`: 10 to 16 facts of that vision that the text leaves open or ambiguous and that change what happens in some case: each one sentence, concrete (a name, a number, an order, a rule), as you would tell a new colleague. Not what the text says already.

<process>
${source}
</process>`;
const ANSWER = `Someone is about to turn your process into an automated workflow and interviews you first. Answer each question from your vision; where it says nothing, decide as its owner would, in line with it. "Yes" accepts the recommended answer; accept it only when it fits your vision, and otherwise say what holds instead, in one or two sentences. Volunteer nothing that was not asked.`;

// ------------------------------------------------------------------------------------------- the interviewer
const asker = { model: "opus", effort: "medium" };
const GRILL = `A written process will be turned into an automated workflow. Before that work starts, you interview its owner relentlessly until you reach a shared understanding of the process itself. Nothing is designed yet: ask about the process, never about how to build it.

Map it as a **design tree**: every decision branches into the decisions that hang off it. Its main branches, from the trunk:
1. **Purpose and ends:** what it is for, every way it can end, and what is true at each.
2. **Roles:** who takes part (people, assistants, outside systems), what each wants, decides and by what rule, and never does.
3. **Entities:** the things it handles, their states, and what moves each from one state to the next.
4. **Interactions:** who hands what to whom, who waits for whom, what may be refused, sent back or repeated, and how often.
5. **Stages and their contracts:** the big stages; what each needs, what it gives, and the facts that must hold before the next may start.
6. **Artefacts:** what is produced, what it must contain, who accepts it.
7. **Limits and exceptions:** numbers, deadlines, silence, refusal, mistakes, cancelling, two things at once.

Work the tree in **rounds**. The **frontier** is every decision whose prerequisites are settled: what you can ask now without guessing at answers you have not heard. Ask the whole frontier in one round, each question with your recommended answer, worded so that "yes" accepts it. A question that depends on another still open belongs to a later round. Each round of answers reshapes the tree.

- Facts the text settles are yours to find: never ask them. Decisions are the owner's: put each to them.
- Ask only what changes what happens in some case. Test fuzzy words and boundaries with a concrete case ("Ana is asked twice and never answers: what then?").
${SHORT ? "- You have twelve questions in all, over two rounds. Spend them on what changes where a run goes or how it ends: who decides, what a refusal, a repeat, a silence or a reached limit leads to, what must hold before a stage may start or the process may end. Prefer the case that happens every month to the one that happens once. Ask nothing about wording, formats, notices, records or rare coincidences.\n" : ""}- At most ten questions a round and ${ROUNDS} rounds. The session is done when the frontier is empty: every branch visited, nothing left silently assumed.

Return \`{ "questions": [{ "id", "branch", "title", "question", "recommended" }] }\`; an empty list when the frontier is empty.

<process>
${source}
</process>`;
const GROUND = `The interview is over. Write the **ground**: what you and the owner now both hold of this process, for someone who has the process text too and will formalize it without being able to ask. Plain facts, no advice on how to build it, and nothing neither the text nor the owner said.${SHORT ? " At most 700 words: what the text says already in one place needs no second one." : ""} Where the owner settled something the text leaves open, mark it "(owner)". Markdown, these headings, each entry a line or two:

## Purpose and ends
## Roles
(each: goal, how they behave, what they decide and by what rule, what they never do)
## Entities and their lifecycles
(each: its states as facts, and what moves it on)
## Interactions
(who → whom: what passes, and what may follow)
## Stages and their contracts
(each: needs, gives, goal, acceptance as facts that can be found false, ways out)
## Artefacts
## Limits and exceptions`;

const vfile = join(dir, "vision.json");
if (!existsSync(vfile)) {
  const v = await turn(
    "owner",
    { ...owner, schema: obj({ vision: text, facts: list(text) }) },
    VISION,
  );
  writeFileSync(vfile, JSON.stringify(v, null, 1));
  writeFileSync(
    join(dir, "vision.md"),
    `${v.vision}\n\n## What the text leaves open\n\n${v.facts.map((f, i) => `${i + 1}. ${f}`).join("\n")}\n`,
  );
  if (process.env.VISION_ONLY) process.exit(0);
}
const vision = readFileSync(join(dir, "vision.md"), "utf8");
delete own.owner;
delete totals.owner;
const talk = [];
const ask = {
  ...asker,
  schema: obj({
    questions: list(
      obj({ id: text, branch: text, title: text, question: text, recommended: text }),
    ),
  }),
};
const answer = {
  ...owner,
  tools: "WebSearch,WebFetch",
  schema: obj({ answers: list(obj({ id: text, answer: text, accepts: { type: "boolean" } })) }),
};
let prompt = GRILL;
let asked = 0;
let changed = 0;
let rounds = 0;
for (; rounds < ROUNDS; rounds++) {
  const { questions } = await turn("asker", ask, prompt);
  if (!questions.length) break;
  asked += questions.length;
  const said = questions
    .map(
      (q) => `**${q.id}. ${q.title}** (${q.branch}): ${q.question}\nRecommended: ${q.recommended}`,
    )
    .join("\n\n");
  const first = rounds
    ? ""
    : `${ANSWER}\n\n<process>\n${source}\n</process>\n\n<your-vision>\n${vision}\n</your-vision>\n\n`;
  const { answers } = await turn("owner", answer, `${first}The next questions:\n\n${said}`);
  changed += answers.filter((a) => !a.accepts).length;
  const heard = answers
    .map((a) => `**${a.id}** ${a.accepts ? "Yes. " : ""}${a.answer}`)
    .join("\n\n");
  talk.push(`# Round ${rounds + 1}\n\n${said}\n\n## The owner\n\n${heard}`);
  writeFileSync(join(dir, "talk.md"), `${talk.join("\n\n")}\n`);
  prompt = `The owner answers:\n\n${heard}\n\nThe next round (${ROUNDS - rounds - 1} left), or an empty list when the frontier is empty.`;
}
let { ground } = await turn(
  "asker",
  { ...asker, schema: obj({ ground: text }) },
  `${rounds < ROUNDS ? "" : `${prompt}\n\nNo round is left. `}${GROUND}`,
);
// shared understanding is the owner's to confirm
const check = await turn(
  "owner",
  { ...owner, schema: obj({ wrong: list(obj({ says: text, holds: text })) }) },
  `They wrote down what you both now hold. List what is wrong in it against your vision and your answers: what it says, and what holds instead. Nothing on style, and nothing that is merely missing. An empty list confirms it.\n\n${ground}`,
);
if (check.wrong.length)
  ({ ground } = await turn(
    "asker",
    { ...asker, schema: obj({ ground: text }) },
    `The owner corrects these; write the whole ground again with them right:\n\n${check.wrong.map((w) => `- it says: ${w.says}\n  holds: ${w.holds}`).join("\n")}`,
  ));
writeFileSync(join(dir, "ground.md"), `${ground.trim()}\n`);
const r3 = (n) => Math.round(n * 1000) / 1000;
const row = {
  scenario,
  rounds,
  asked,
  changed,
  corrected: check.wrong.length,
  words: ground.split(/\s+/).length,
  cost: r3(own.asker.cost),
  sec: own.asker.sec,
  ownerCost: r3(own.owner.cost),
  ownerSec: own.owner.sec,
};
writeFileSync(join(dir, "row.json"), JSON.stringify(row));
console.log(JSON.stringify(row));
