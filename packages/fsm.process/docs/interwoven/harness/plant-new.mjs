#!/usr/bin/env node
// plant-new.mjs: new faults for design C (checkout), to try the check with "what an event says as a value" on faults that
// were not known when it was written. One AI thinks of eight slips from the owner's description alone: it does not see
// the design, the form, the checker, or the first eight faults. A second plants them in C and is told of no checker either.
// The check itself (check.mjs, plant-facts.mjs) stays as it was committed before.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { casesOf, load, score } from "./cases.mjs";
import { check } from "./check.mjs";
import { arr, ask, obj, text, WORK } from "./claude.mjs";
import { withFacts } from "./plant-facts.mjs";
import { design } from "./score.mjs";

const root = join(import.meta.dirname, "..");
const read = (...f) => readFileSync(join(root, ...f), "utf8");
const thought = await ask(
  "plant slips",
  `Below is how a web shop describes its process, and the events its program hears. Somebody will write that program. Think of eight different slips such a writer could really make, all of the kind "this was not thought of": a course of events, a combination or an answer that the writer forgot, so that then nothing happens or the wrong thing. Spread them over the whole process, from the first basket to the return of goods. Each must show in what the program does. Give each in one or two sentences: what was not thought of, and what the program does then.

${read("processes/checkout/source.md")}

THE EVENTS
${read("processes/checkout/events.json")}`,
  obj({ slips: arr(text) }),
);
const slips = thought.value.slips.slice(0, 8);
const files = ["play.json", "scenes.mjs"];
const from = join(root, "made/checkout/stage-1");
const planted = await ask(
  "plant new stage-1",
  `Below is a program that runs a web shop's process. For a test of review tools, make eight faulty versions of it, each with exactly one fault, each on its own from the original. Plant each fault the way it would be there if its writer had made that mistake while writing: where a case "was not thought of", the part that deals with it is missing (the branch, the outcome, the rule, the clock), and nothing in the program points to the gap. The program must still load. Do not add comments. Give each version as edits: \`file\`, \`find\` (a text that is there exactly once, copied to the letter) and \`replace\`.

The faults:
${slips.map((f, i) => `${i + 1}. ${f}`).join("\n")}

${files.map((x) => `--- ${x}\n${readFileSync(join(from, x), "utf8")}`).join("\n\n")}`,
  obj({
    versions: arr(
      obj({ n: { type: "integer" }, edits: arr(obj({ file: text, find: text, replace: text })) }),
    ),
  }),
  { budget: 1.5 },
);
const events = Object.keys(JSON.parse(read("processes/checkout/events.json")));
const said = async (dir) => {
  const code = await import(pathToFileURL(join(dir, "scenes.mjs")).href);
  const play = readFileSync(join(dir, "play.json"), "utf8");
  const all = (r) => [...r.problems, ...r.notes];
  return {
    plain: all(check(JSON.parse(play), events, code)),
    facts: all(check(withFacts(JSON.parse(play)), events, code)),
  };
};
const before = await said(from);
const p = await load("checkout");
const cases = (await casesOf(p, 1001, 200)).filter((_, i) => i % 2 === 0);
const rows = [];
for (const v of planted.value.versions) {
  const dir = join(WORK, "plant-new", String(v.n));
  mkdirSync(dir, { recursive: true });
  for (const x of files) copyFileSync(join(from, x), join(dir, x));
  const row = { n: v.n, slip: slips[v.n - 1] };
  try {
    for (const e of v.edits) {
      const s = readFileSync(join(dir, e.file), "utf8");
      if (s.split(e.find).length !== 2)
        throw new Error(`"${e.find.slice(0, 60)}" is not there once`);
      writeFileSync(
        join(dir, e.file),
        s.replace(e.find, () => e.replace),
      );
    }
    const now = await said(dir);
    for (const k of ["plain", "facts"])
      row[k] = now[k].filter((x) => !before[k].includes(x)).slice(0, 3);
    const { runtime } = await design(dir);
    row.casesWrong = 0;
    for (const c of cases) row.casesWrong += !(await score(p, c, runtime)).right;
  } catch (e) {
    row.bad = e.message;
  }
  rows.push(row);
  console.log(row);
}
writeFileSync(
  join(root, "made/planted/stage-1-new.json"),
  JSON.stringify({ slips, versions: planted.value.versions }, null, 1),
);
writeFileSync(join(root, "results/planted-stage-1-new.json"), JSON.stringify(rows, null, 1));
