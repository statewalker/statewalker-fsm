#!/usr/bin/env node
// readers.mjs <scenario> <tag>…: ten questions of the key answered by fresh readers: one with the source only, one for
// each model with its generated MAPPING.md only. A blind grader compares the answers with the key's. ../read/<scenario>.json
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { ask, list, obj, ROOT, read, readJson, SCRATCH, text, write } from "./agent.mjs";

const [sc, ...tags] = process.argv.slice(2);
const qs = readJson(ROOT, "scenarios", sc, "key.json").questions;
const docs = { source: read(ROOT, "scenarios", sc, "source.md") };
for (const t of tags) docs[t] = read(SCRATCH, "lib", t, sc, "MAPPING.md");
const given = {};
await Promise.all(
  Object.entries(docs).map(async ([side, doc]) => {
    given[side] = (
      await ask({
        label: `read ${side} ${sc}`,
        tier: "normal",
        effort: "low",
        schema: obj({ answers: list(text) }),
        prompt: `You take part in this process. Answer from the document alone, each question in one or two sentences; say "the document does not say" when it does not.

<document>
${doc}
</document>

${qs.map((q, i) => `${i + 1}. ${q.question}`).join("\n")}

Return ${qs.length} \`answers\`, in order.`,
      })
    ).answers;
  }),
);
const sides = Object.keys(docs).sort(
  (a, b) => ((`${sc}${a}`.length * 7) % 5) - ((`${sc}${b}`.length * 7) % 5),
);
const verdict = { type: "string", enum: ["right", "partly", "wrong", "does not say"] };
const names = ["A", "B", "C", "D"].slice(0, sides.length);
const g = await ask({
  label: `grade reading ${sc}`,
  tier: "big",
  effort: "low",
  schema: obj({
    grades: list(
      obj({
        question: { type: "integer" },
        ...Object.fromEntries(names.map((n) => [n, verdict])),
        why: text,
      }),
    ),
  }),
  prompt: `Grade answers to questions about a written process against the reference answers. \`right\`: says what the reference says (more detail is fine unless it contradicts); \`partly\`: misses part of it or adds something the reference contradicts; \`wrong\`; \`does not say\`: the reader found no answer. You do not know what each reader read.

${qs.map((q, i) => `## ${i + 1}. ${q.question}\nReference: ${q.answer} ("${q.src}")\n${names.map((n, j) => `${n}: ${given[sides[j]][i]}`).join("\n")}`).join("\n\n")}`,
});
const words = Object.fromEntries(Object.entries(docs).map(([s, d]) => [s, d.split(/\s+/).length]));
const score = Object.fromEntries(
  sides.map((s, j) => [
    s,
    g.grades.reduce((n, x) => n + ({ right: 1, partly: 0.5 }[x[names[j]]] ?? 0), 0),
  ]),
);
mkdirSync(join(ROOT, "read"), { recursive: true });
write(join(ROOT, "read", `${sc}.json`), {
  words,
  score,
  questions: qs.map((q, i) => ({
    question: q.question,
    reference: q.answer,
    ...Object.fromEntries(
      sides.map((s, j) => [s, { answer: given[s][i], grade: g.grades[i][names[j]] }]),
    ),
    why: g.grades[i].why,
  })),
});
console.log(sc, "words", JSON.stringify(words), "score of 10", JSON.stringify(score));
