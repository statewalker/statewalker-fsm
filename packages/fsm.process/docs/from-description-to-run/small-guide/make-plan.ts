// make-plan.ts <source.md> <out folder>: an agent reads a written process, asks its owner, writes the plan and mends what
// the check finds. answers.json in the folder ({question, answer}[]) holds what the owner said; without it the open
// questions are written to questions.json, and with --expert a second agent answers them in the owner's place.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ask, list, obj, spent, text } from "./ask.ts";
import { HERE, type Json } from "./guide.ts";
import { checkPlan, planText } from "./plan.ts";

const [src, out, ...flags] = process.argv.slice(2) as [string, string];
const source = readFileSync(src, "utf8");
mkdirSync(out, { recursive: true });
const save = (f: string, x: Json) =>
  writeFileSync(join(out, f), typeof x === "string" ? x : `${JSON.stringify(x, null, 2)}\n`);
const load = (f: string) =>
  existsSync(join(out, f)) ? JSON.parse(readFileSync(join(out, f), "utf8")) : undefined;
const example = (f: string) => readFileSync(join(HERE, "plans", f), "utf8");
const system = `You turn a written process into a plan.\n\n${readFileSync(join(HERE, "PLAN-GUIDE.md"), "utf8")}\n\`\`\`json\n${example("guest-talk.json")}\`\`\`\n\n\`\`\`json\n${example("boat-repair.json")}\`\`\``;
const QA = list(obj({ question: text, answer: text }));

let answers: Json[] | undefined = load("answers.json");
if (!answers) {
  const { questions } =
    load("questions.json") ??
    (await ask({
      label: "plan: questions",
      tier: "big",
      effort: "medium",
      system,
      schema: obj({ questions: list(text) }),
      prompt: `<process>\n${source}\n</process>\n\nBefore you write the plan: what does the text leave open that its owner must settle, so that a real case does not get stuck or go wrong? Silence and how long to wait, a refusal, a disagreement, who stands in, who is told, what happens to dates. At most 15 questions, the most important first, each to be answered in a sentence or two.`,
    }));
  save("questions.json", { questions });
  if (!flags.includes("--expert")) {
    console.log(
      `${questions.length} questions in ${out}/questions.json; put the answers into answers.json`,
    );
    process.exit(0);
  }
  ({ answers } = await ask({
    label: "plan: owner",
    tier: "big",
    effort: "medium",
    schema: obj({ answers: QA }),
    system:
      "You are the owner of a process and have led it many times. You answer the questions of somebody who writes it down for others, in one or two plain sentences each, as you would really handle it. Do not contradict the text. Where it is a matter for the person who leads the case, say so.",
    prompt: `<process>\n${source}\n</process>\n\n${(questions as string[]).map((q, i) => `${i + 1}. ${q}`).join("\n")}`,
  }));
  save("answers.json", answers);
}
const given = `<process>\n${source}\n</process>\n\n<answers-of-its-owner>\n${(answers as Json[]).map((a) => `- ${a.question}\n  ${a.answer}`).join("\n")}\n</answers-of-its-owner>`;
const parse = (s: string) => JSON.parse(s.slice(s.indexOf("{"), s.lastIndexOf("}") + 1));
const PLAN = obj({ plan: text });
const plan: Json = parse(
  (
    await ask({
      label: "plan: write",
      tier: "big",
      effort: "medium",
      system,
      schema: PLAN,
      prompt: `${given}\n\nWrite the plan, as JSON text in \`plan\`.`,
    })
  ).plan,
);
const mend = async (what: string, label: string) => {
  const { edits } = await ask({
    label,
    tier: "big",
    effort: "medium",
    system,
    schema: obj({ edits: list(obj({ path: text, value: text })) }),
    prompt: `${given}\n\n<plan>\n${JSON.stringify(plan, null, 1)}\n</plan>\n\n${what}\n\nReturn \`edits\` in order: \`path\` into the plan with ids or numbers in place of list positions, such as "facts/day/tell", "storylines/Room/stages/Book/limit" or "facts/newFact" (a new one goes to the end; "storylines/Room/stages/New@2" puts it at position 2), and \`value\`, the new value as JSON text, or "" to take it out.`,
  });
  for (const e of edits) edit(plan, e.path, e.value);
};
function edit(at: Json, path: string, value: string) {
  const keys = path.split("/");
  const last = keys.pop() as string;
  const find = (x: Json, k: string) =>
    Array.isArray(x) ? (x.find((y) => y?.id === k) ?? x[Number(k)]) : x?.[k];
  for (const k of keys) {
    const next = find(at, k);
    if (next === undefined) return console.log(`no such place: ${path}`);
    at = next;
  }
  const v = value === "" ? undefined : JSON.parse(value);
  if (!Array.isArray(at)) {
    if (v === undefined) delete at[last];
    else at[last] = v;
    return;
  }
  const [id, pos] = last.split("@");
  const i = at.findIndex((y: Json, n: number) => y?.id === id || String(n) === id);
  if (v === undefined) at.splice(i, i < 0 ? 0 : 1);
  else if (i >= 0 && pos === undefined) at[i] = v;
  else at.splice(pos === undefined ? at.length : Number(pos), 0, v);
}
const checked = async (label: string) => {
  for (let n = 1; n <= 4; n++) {
    const bad = checkPlan(plan, source);
    console.log(`${label} ${n}: ${bad.length} remarks`);
    if (!bad.length) return true;
    save("remarks.txt", bad.join("\n"));
    await mend(
      `The check says:\n${bad.map((b) => `- ${b}`).join("\n")}\n\nMend each, by its meaning, not only its form.`,
      "plan: mend",
    );
  }
  return checkPlan(plan, source).length === 0;
};
await checked("written");
// Somebody fresh plays a few cases through in their head; one round of mending.
const { findings } = await ask({
  label: "plan: reader",
  tier: "big",
  effort: "high",
  system,
  schema: obj({ findings: list(obj({ what: text, mend: text })) }),
  prompt: `${given}\n\n<plan>\n${planText(plan)}</plan>\n\nYou did not write this plan. Walk through it three times as the program would, stage by stage, with people who answer as people do: a case where all goes well; one where somebody is silent and somebody refuses; one where unasked news changes what was settled, late. For every step ask who must hear of it. Report only what would go wrong in a case by the text or the owner's answers: somebody who must be told or asked and is not, a step too early or too late, a dead end, a wrong end, an answer that has no place. For each: \`what\` happens to whom, and how to \`mend\` the plan. At most 12, the gravest first.`,
});
save("findings.json", findings);
if (findings.length)
  await mend(
    `A fresh reader found:\n${findings.map((f: Json) => `- ${f.what} Mend: ${f.mend}`).join("\n")}\n\nMend what is right in this; leave what is not.`,
    "plan: mend",
  );
const fine = await checked("read");
save("plan.json", plan);
save("plan.md", planText(plan));
console.log(
  `${fine ? "the plan is ready" : "NOT READY"}: ${plan.storylines.length} storylines, ${plan.storylines.flatMap((l: Json) => l.stages).length} stages, ${plan.facts.length} facts; $${spent.usd.toFixed(2)}`,
);
process.exit(fine ? 0 : 1);
