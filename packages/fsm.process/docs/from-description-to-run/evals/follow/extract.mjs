#!/usr/bin/env node
// extract.mjs <run>: artefacts → dated facts, once, a day at a time, as they would come in. Each fact names its case,
// its artefact with the words that show it, the day it happened, and, where one fits, the step and answer of the
// process's state machine that it is (the machine's own forms are the vocabulary). Writes results/<run>/facts.json.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { arr, ask, obj, spent, text } from "../from-artefacts/ask.mjs";
import { EVIDENCE, show } from "../from-artefacts/show.mjs";
import { MODELS, ROUTES, vocabulary } from "./models.mjs";

const here = import.meta.dirname;
const run = process.argv[2];
const until = process.argv[3] ?? "9999";
const out = join(here, "results", run);
mkdirSync(out, { recursive: true });
const all = JSON.parse(
  readFileSync(join(here, "../from-artefacts/material/running.json"), "utf8"),
).filter((a) => a.at < until);
const days = [...new Set(all.map((a) => a.at.slice(0, 10)))];

const SCHEMA = obj({
  newCases: arr(
    obj({
      id: text,
      kind: { type: "string", enum: ["onboarding", "purchase"] },
      name: text,
      more: text,
    }),
  ),
  links: arr(obj({ artefact: text, cases: arr(text) })),
  facts: arr(
    obj({
      case: text,
      artefact: text,
      happened: text,
      what: text,
      quote: text,
      standing: {
        type: "string",
        enum: ["new", "repeats", "corrects", "contradicts, less believable"],
      },
      step: text,
      answer: text,
      values: arr(obj({ name: text, value: text })),
    }),
  ),
});
const HEAD = `You read what comes into an office, a day at a time, and keep the record of its running cases as dated facts. There are two kinds of case: the **onboarding** of one new colleague, and one **purchase**. Everything else is other traffic: leave it out.

${EVIDENCE}

The steps people take in the two processes, each with its answers and their fields. This is the vocabulary for \`step\`, \`answer\` and \`values\`:

${Object.entries(MODELS)
  .map(([kind, m]) => `## ${kind}\n${vocabulary(m, ROUTES[kind])}`)
  .join("\n\n")}

Return:
- \`newCases\`: cases that start today and are not in the record: \`id\` (o1, o2 … for onboardings, p1, p2 … for purchases, going on from the record), \`name\` (the new colleague, or what is bought), \`more\` (manager and start date, or requester, quantity, price, supplier, order number).
- \`links\`: every artefact of today that concerns a case, with all its cases, also when it holds no new fact. A mail may concern several; a sheet or calendar concerns those it says something new about. People with similar names are different people: go by the full name, the dates, the department.
- \`facts\`: one for each thing that happened or was promised, asked for, refused or decided in a case. One artefact may hold several, about several cases and about earlier days ("they have been here since Monday").
  - \`happened\`: the day it happened (YYYY-MM-DD), which may be before the mail; the mail's day when nothing says otherwise. 2027-01-04 was a Monday.
  - \`what\`: one short sentence that is clear without the mail (who, what, how many, which number, which date). \`quote\`: the words that show it, at most 25 of them.
  - \`standing\`: \`new\`; \`repeats\` (already in the record); \`corrects\` (the record was wrong, this is right); or \`contradicts, less believable\` (this says otherwise than the record, and the record is more trustworthy: the person who did the work knows better than a sheet kept by hand).
  - \`step\`, \`answer\`: the step of that process this fact **completes**, exactly as written above, or "" for both when it completes none (a question, a reminder, a promise, small news). Never choose a step only because it comes next. \`values\`: the fields of that answer that are known, by their names; pieces and money as plain numbers; dates as YYYY-MM-DD. For invoices, payments, deliveries and cancelled pieces give also \`number\` (of the invoice), \`amount\` and \`pieces\` where they are said, even when the step has no such field.
- A **sheet** is kept by hand, late and with mistakes: give only what is new against the record or contradicts it. A blank cell says nothing. A **calendar** shows plans: nothing happened because it stands there.
- What nobody says did not happen as far as the record goes: no fact without words that show it.`;

const record = new Map();
const facts = [];
const links = {};
let usd = 0;
let sec = 0;
const perDay = [];
for (const day of days) {
  const mine = all.filter((a) => a.at.startsWith(day));
  const known = [...record.values()]
    .map(
      (c) =>
        `<case id="${c.id}" kind="${c.kind}">${c.name}; ${c.more}\n${c.facts.map((f) => `  ${f.happened} ${f.what} [${f.artefact}]`).join("\n")}\n</case>`,
    )
    .join("\n");
  const r = await ask(
    `extract-${run}/${day}`,
    `${HEAD}\n\n<record>\n${known || "No case yet."}\n</record>\n\nToday is ${new Date(`${day}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "long", timeZone: "UTC" })} ${day}. What came in:\n\n${mine.map(show).join("\n\n")}`,
    SCHEMA,
  );
  usd += r.usd;
  sec += r.sec;
  perDay.push({ day, usd: r.usd, artefacts: mine.length });
  const v = r.value;
  for (const c of v.newCases) if (!record.has(c.id)) record.set(c.id, { ...c, facts: [] });
  for (const l of v.links)
    links[l.artefact] = [...new Set([...(links[l.artefact] ?? []), ...l.cases])];
  for (const f of v.facts) {
    const a = mine.find((x) => x.id === f.artefact);
    const c = record.get(f.case);
    if (!a || !c) {
      console.log(`${run} ${day}: dropped a fact of ${f.case} in ${f.artefact}: ${f.what}`);
      continue;
    }
    links[f.artefact] = [...new Set([...(links[f.artefact] ?? []), f.case])];
    const fact = {
      ...f,
      reported: a.at,
      happened: /^\d{4}-\d\d-\d\d$/.test(f.happened) ? f.happened : day,
      values: Object.fromEntries(f.values.map((x) => [x.name, x.value])),
    };
    facts.push(fact);
    if (f.standing !== "repeats") c.facts.push(fact);
  }
}
const cases = [...record.values()].map(({ facts: _f, ...c }) => c);
writeFileSync(
  join(out, "facts.json"),
  JSON.stringify({ usd, sec, perDay, cases, links, facts }, null, 1),
);
console.log(
  `${run}: ${cases.length} cases, ${facts.length} facts (${facts.filter((f) => f.step).length} with a step) from ${all.length} artefacts in ${days.length} days, $${usd.toFixed(2)}, ${sec}s; spent $${spent().toFixed(2)}`,
);
