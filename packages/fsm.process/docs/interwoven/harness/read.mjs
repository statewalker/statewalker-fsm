#!/usr/bin/env node
// read.mjs <process>/<design>-<n>[:play] … : fresh readers list what they see in a design, and follow stuck cases; then
// a blind marker holds it against key.md. Tiers of the readers: READERS=small,normal
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { load } from "./cases.mjs";
import { arr, ask, obj, pool, text } from "./claude.mjs";
import { playCase } from "./host.mjs";
import { RUNTIMES } from "./runtimes.mjs";
import { design } from "./score.mjs";
import { iso, ms, START } from "./time.mjs";

const root = join(import.meta.dirname, "..");
const FORM = {
  handlers:
    "The program is a set of event handlers (`on`) over tables (`db`). `later` sends an event of the program's own at a time to come; `jobs` run every so often. `call(operation, input, key)` does something outside, once for each key; what fails is tried again by the host, and an event whose handler did not finish is delivered again.",
  scripts:
    "The program is a set of durable scripts. `route` says which run of which script hears an event. A run lasts for days or months: after a rest it goes on where it was. `step.do` does something once, `step.waitForEvent` waits for one of some events, or gives null when its time is over, `step.sleep` waits. `call(operation, input, key)` does something outside, once for each key; what fails is tried again.",
  facts:
    "The program is a set of rules over a list of dated facts that only grows. Each event is a fact, and each act of the program with its answer is one too (`did:<operation>`). A rule gives what is due: `{ id, call, input }` for an act outside or `{ id, state }` for a fact of its own, with `at` when it is due at a later time. Each id is done once, ever. After each act all rules are asked anew.",
  stage:
    "`play.json`: each `storyline` is a small state machine (`-`: not begun); `clocks` give a cue after a time in a state or at a date the storyline keeps. Storylines meet only in `scenes`: a scene begins with its cue, an event, a clock's cue or another scene's; `on` says which storylines are on stage; the outcome whose `when` fits their states is taken, and its `moves` are made together. `else` is for what no other outcome fits. `scenes.mjs` holds the inside of each scene: `cast` picks who is on stage, `play` does the work and names the outcome where more than one fits. `crowd` moves others of a storyline.",
};
const strip = (code) => code; // the maker's own comments stay: they are part of what one gets to read
export function material(process, id, only) {
  const form = id
    .split(/-(?=\d+$)/)[0]
    .replace("+", "")
    .replace("small-", "");
  const f = RUNTIMES[form];
  const files = only ? [f.more] : [f.more, f.file].filter(Boolean);
  const body = files
    .map((x) => `--- ${x}\n${strip(readFileSync(join(root, "made", process, id, x), "utf8"))}`)
    .join("\n\n");
  return { form, body, size: body.length };
}
const LIST = obj({
  items: arr(obj({ kind: { type: "string", enum: ["decision", "loop", "wait"] }, what: text })),
});
const list = (
  m,
  process,
) => `You are given a program that runs a business process (${process === "checkout" ? "how a web shop sells lamps" : "how a company holds its general assembly"}). You have never seen a description of the process; the program is all there is.

${FORM[m.form]}

Read it and list, in the words of the business and not of the code, **all points where the course of the process turns**: every decision (which cases are told apart, and what follows in each), every loop (what is repeated, and when it stops), every wait (for what or whom, how long, and what happens when nothing comes). One item for each. Be complete and exact about numbers, limits and exceptions. Leave out technical matters (retries, storage).

${m.body}`;
const CASES = obj({ cases: arr(obj({ case: text, stands: text, waits: text, next: text })) });
const stuck = (
  m,
  cases,
) => `You are given a program that runs a business process, and what it keeps about ${cases.length} running cases, each at one moment. People ask you about them.

${FORM[m.form]}

For each case answer in the words of the business, shortly and exactly:
- \`stands\`: where does the thing asked about stand at this moment?
- \`waits\`: what is the process waiting for: from whom, and until when (date and time)?
- \`next\`: the answer to the question put for this case.

${m.body}

${cases.map((c) => `=== case ${c.id}. It is ${iso(c.at)} now.\nAsked about: ${c.about}\nQuestion for \`next\`: ${c.question}\nWhat the program keeps:\n${JSON.stringify(c.dump)}`).join("\n\n")}`;
const MARK = obj({
  items: arr(
    obj({ n: { type: "integer" }, found: { type: "string", enum: ["yes", "partly", "no"] } }),
  ),
  wrong: arr(text),
});
const mark = (
  key,
  items,
) => `Somebody listed the decision points, loops and waits of a process. Hold the list against the key, item by item.

For each of the numbered items of the key say whether the list has it: \`yes\` (the same turn of events, with its limits and what follows), \`partly\` (it is touched, but a limit, a case or what follows is missing or wrong), \`no\`. One item of the list may answer several of the key and the other way round. The words may differ. Then give in \`wrong\` each statement of the list that contradicts the key; what is only more detailed or not in the key is not wrong.

THE KEY
${key}

THE LIST
${items.map((x) => `- (${x.kind}) ${x.what}`).join("\n")}`;
const MARKCASES = obj({
  cases: arr(
    obj({
      case: text,
      stands: { type: "boolean" },
      waits: { type: "boolean" },
      next: { type: "boolean" },
      why: text,
    }),
  ),
});
const markCases = (
  key,
  got,
) => `Somebody answered questions about running cases of a business process. Hold each answer against the key. \`stands\`, \`waits\` and \`next\` are true when the answer says what the key says in the main thing; a time may be off by an hour; more detail is no fault; a contradiction or a missing main thing is false.

THE KEY
${JSON.stringify(key, null, 1)}

THE ANSWERS
${JSON.stringify(got, null, 1)}`;

/** A marker that left cases out is asked again. */
async function whole(n, name, prompt, schema, opt) {
  let r;
  for (let i = 0; i < 3; i++) {
    r = await ask(
      name,
      i ? `${prompt}\n\nAnswer for all ${n} cases.${"!".repeat(i - 1)}` : prompt,
      schema,
      opt,
    );
    if (!n || r.value.cases.length === n) return r;
  }
  throw new Error(`${name}: ${r.value.cases.length} of ${n} cases marked`);
}
async function one(name) {
  const [proc, rest] = name.split("/");
  const [id, only] = rest.split(":");
  const m = material(proc, id, only);
  const key = readFileSync(join(root, "processes", proc, "key.md"), "utf8").split(
    "## Decision points, loops and waits",
  )[1];
  const p = await load(proc);
  const stuckKey = existsSync(join(root, "processes", proc, "stuck.json"))
    ? JSON.parse(readFileSync(join(root, "processes", proc, "stuck.json"), "utf8"))
    : [];
  const { runtime } = await design(join(root, "made", proc, id));
  const cases = [];
  for (const c of stuckKey) {
    const until = START + ms(c.until);
    const seen = await playCase({
      play: p.play,
      silent: p.silent,
      scenario: { ...c.scenario, until },
      runtime,
    });
    cases.push({ id: c.id, at: until, about: c.about, question: c.question, dump: seen.dump });
  }
  const out = [];
  for (const tier of (process.env.READERS ?? "small,normal").split(",")) {
    const tag = `${proc}-${rest.replace(":", "-")}-${tier}`;
    const l = await ask(`read ${tag}`, list(m, proc), LIST, { tier });
    const k = await whole(0, `mark ${tag}`, mark(key, l.value.items), MARK, { tier: "big" });
    const got = Object.fromEntries(
      ["yes", "partly", "no"].map((x) => [x, k.value.items.filter((i) => i.found === x).length]),
    );
    const row = {
      process: proc,
      design: rest,
      tier,
      chars: m.size,
      items: l.value.items.length,
      ...got,
      wrong: k.value.wrong.length,
      points: Math.round(((got.yes + got.partly / 2) / k.value.items.length) * 100),
      missed: k.value.items.filter((i) => i.found === "no").map((i) => i.n),
      wrongs: k.value.wrong,
      readUsd: l.usd,
    };
    if (cases.length) {
      const s = await ask(`stuck ${tag}`, stuck(m, cases), CASES, { tier });
      const mk = await whole(
        cases.length,
        `markstuck ${tag}`,
        markCases(
          stuckKey.map(({ id: i, about, question, key: kk }) => ({
            case: i,
            about,
            question,
            ...kk,
          })),
          s.value.cases,
        ),
        MARKCASES,
        { tier: "big" },
      );
      row.stuck = mk.value.cases.reduce((a, c) => a + c.stands + c.waits + c.next, 0);
      row.stuckOf = cases.length * 3;
      row.dumpChars = JSON.stringify(cases.map((c) => c.dump)).length;
      row.stuckWhy = mk.value.cases
        .filter((c) => !(c.stands && c.waits && c.next))
        .map((c) => `${c.case}: ${c.why}`);
    }
    console.log(
      tag,
      row.points,
      `${got.yes}/${got.partly}/${got.no}`,
      "wrong",
      row.wrong,
      "stuck",
      row.stuck,
      "/",
      row.stuckOf,
      "chars",
      row.chars,
    );
    writeFileSync(join(root, "results", `read-${tag}.json`), JSON.stringify(row, null, 1));
    out.push(row);
  }
  return out;
}
if (process.argv[1] === import.meta.filename) await pool(process.argv.slice(2), 2, one);
