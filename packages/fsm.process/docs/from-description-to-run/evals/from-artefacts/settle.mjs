#!/usr/bin/env node
// settle.mjs [questions.json answers.txt]: the owner, played by an agent that holds truth/owner.md, answers the first
// reading's questions, and only those; a writer who sees the reading and the answers writes the purchase process down
// (results/settled/purchase.md). With two arguments: the owner answers the Formalizer's interview instead.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { arr, ask, obj, spent, text } from "./ask.mjs";

const here = import.meta.dirname;
const read = (f) => readFileSync(join(here, f), "utf8");
const out = join(here, "results/settled");
mkdirSync(out, { recursive: true });
const ANSWERS = obj({
  answers: arr(
    obj({
      id: text,
      answer: text,
      settles: {
        type: "string",
        enum: ["rule", "habit", "mistake", "does not matter", "I do not know"],
      },
    }),
  ),
});
const owner = (
  questions,
) => `You own the work described below and play its owner in an interview. Answer each question from what you know, in one or two sentences, as a busy person would. Say whether what was seen is a rule, a habit or a mistake. Where your knowledge says nothing, pick what a sensible owner would want and say "I do not know, but let us do …" (\`I do not know\`). Never volunteer something that was not asked.

<what-you-know>
${read("truth/owner.md")}

The written onboarding process:
${read("../scenarios/s8-onboarding/source.md")}
</what-you-know>

<questions>
${questions}
</questions>

One answer for each question, with its \`id\`.`;

const [questionsFile, answersFile] = process.argv.slice(2);
if (questionsFile) {
  const { questions } = JSON.parse(readFileSync(questionsFile, "utf8"));
  const r = await ask(
    `settle/interview-${questions.length}`,
    owner(JSON.stringify(questions, null, 1)),
    ANSWERS,
  );
  writeFileSync(
    answersFile,
    r.value.answers.map((a) => `${a.id}: ${a.answer.replace(/\s*\n\s*/g, " ")}\n`).join(""),
  );
  console.log(readFileSync(answersFile, "utf8"));
} else {
  const rebuilt = read("results/rebuild/rebuilt-1.md");
  const asked = rebuilt.slice(rebuilt.indexOf("## Questions to the owner"));
  const a = await ask(
    "settle/owner",
    owner(`${asked}\n\nUse the number of a question as its id.`),
    ANSWERS,
  );
  const said = a.value.answers.map((x) => `${x.id}. (${x.settles}) ${x.answer}`).join("\n");
  writeFileSync(
    join(out, "owner.md"),
    `# The owner's answers\n\n${asked}\n\n## Answers\n\n${said}\n`,
  );
  const w = await ask(
    "settle/purchase",
    `An analyst rebuilt two processes from a company's mailbox and asked their owner the questions below. Write down the **purchase** process only, as a procedure its people could work by: its owner, then numbered steps in order, each with who does what, when, what it needs, the limits and what happens when something is missing, late, refused or wrong; then how it ends. One page at most, plain words. Use what the owner settled; where the owner called something a mistake, write the rule it broke; where nobody settled something, use what the cases show and mark the sentence with "(seen, not settled)". No artefact ids, no names of people (roles only), no counts of cases.

<rebuilt>
${rebuilt}
</rebuilt>

<owner>
${said}
</owner>`,
    obj({ procedure: text }),
    { effort: "medium" },
  );
  writeFileSync(join(out, "purchase.md"), `${w.value.procedure}\n`);
  console.log(`${said}\n\n${w.value.procedure}\nspent $${spent().toFixed(2)}`);
}
