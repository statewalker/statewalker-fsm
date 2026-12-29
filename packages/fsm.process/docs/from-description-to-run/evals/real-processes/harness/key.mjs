#!/usr/bin/env node
// key.mjs <scenario>…: a fresh agent of the big tier reads the source alone and writes what a model of it must hold,
// before any model exists: scenarios/<id>/key.json, and expectations.md made from it for the usual evaluator.
import { ask, existsSync, list, obj, ROOT, read, text, write } from "./agent.mjs";

const bool = { type: "boolean" };
const item = obj({ id: text, says: text, src: text });
const schema = obj({
  participants: list(obj({ id: text, name: text, does: text })),
  interactions: list(
    obj({
      id: text,
      from: text,
      to: list(text),
      sends: text,
      receiverDoes: text,
      whoWaits: text,
      required: bool,
      src: text,
    }),
  ),
  parallel: list(item),
  deadlines: list(item),
  disagreements: list(item),
  exceptions: list(item),
  ends: list(item),
  open: list(obj({ id: text, question: text, whyItMatters: text })),
  paths: list(text),
  questions: list(obj({ question: text, answer: text, src: text })),
  cases: list(
    obj({
      id: text,
      about: text,
      start: text,
      given: text,
      people: list(obj({ who: text, role: text, script: text })),
      events: list(obj({ at: text, from: text, says: text })),
      facts: list(text),
    }),
  ),
});
const prompt = (
  source,
) => `Read this written process whole. Others will turn it into an automated workflow that talks to its participants. You write the key their result is judged by. You never see their result; judge only by the text.

<process>
${source}
</process>

Give:
- \`participants\`: every person, group or outside body that acts, decides, sends or receives. A short id each (\`neighbour\`), used below. No names of people.
- \`interactions\`: every time one participant tells, sends, asks or gives another something the process needs: one entry for each sending, a reply being its own entry. \`from\` one id, \`to\` one or more, \`sends\` what, \`receiverDoes\` what they do with it, \`whoWaits\` who cannot go on before it, and for how long ("nobody" when none). \`required\` false when the text only allows it. \`src\` its words, verbatim. Ids i1, i2, …
- \`parallel\`: what runs, or may run, at the same time (several people asked at once, work going on during a wait, a watch kept during the whole). Ids p1, …
- \`deadlines\`: each limit of time, from when it counts, and what happens when it passes. Ids d1, …
- \`disagreements\`: each point where participants may refuse, contradict, or fall silent, and where that leads. Ids g1, …
- \`exceptions\`: each special case that changes the way. Ids x1, …
- \`ends\`: each way it stops that somebody would tell apart. Ids e1, …
- \`open\`: what the text leaves open **and** a run's way depends on: a question to the owner is right there. Leave out what a reader can settle from the text. The most important first. Ids o1, …
- \`paths\`: six to ten ordinary situations, each from start to end in one or two sentences, that a set of tests must cover.
- \`questions\`: ten questions a participant would ask about the process, each with one short answer the text settles (\`src\`: the words). Mix who, when, what if, and what is at the same time. None about the workflow, none that common sense answers without the text.
- \`cases\`: two cases to be played through with acted people, both ordinary enough to happen and hard on coordination: between them somebody late, somebody refusing, two who contradict each other, and somebody who changes their mind. For each: \`id\` (c1-…, c2-…), \`about\`; \`start\` (a UTC time in 2027, ISO); \`given\` (what is known when it starts, with every detail the first person needs); \`people\`: \`who\` ("Neighbour on the left"; no names), \`role\` (a participant id), \`script\` (what they do when addressed: after how long, what they say or decide, how that changes the second time; only what the text's process would ask them, never what workflow software might); \`events\`: what somebody says unasked, at a time (ISO, UTC); often none; \`facts\`: eight to twelve facts that must hold of a good run, each checkable from a log of messages, answers, documents and the end: who was told what and when, who was not asked, what waited, what the end was. Take only facts the text requires, never one that hangs on a point you list as open. A case ends within the process.

Quote the text exactly. Short, plain sentences. Leave nothing out that matters, and add nothing the text does not hold.`;

const bullets = (l) => l.map((x) => `- **${x.id}** ${x.says} ("${x.src}")`).join("\n");
export const expectations = (k) => `# Expectations (for the evaluator only)

Made from \`key.json\`, which a fresh agent wrote from the source before any model existed.

## Participants

${k.participants.map((p) => `- **${p.id}** (${p.name}): ${p.does}`).join("\n")}

## Interactions

${k.interactions.map((i) => `- **${i.id}**${i.required ? "" : " (allowed, not required)"} ${i.from} → ${i.to.join(", ")}: ${i.sends} Then: ${i.receiverDoes} Waits: ${i.whoWaits}`).join("\n")}

## At the same time

${bullets(k.parallel)}

## Deadlines

${bullets(k.deadlines)}

## Disagreement and silence

${bullets(k.disagreements)}

## Exceptions

${bullets(k.exceptions)}

## Ends

${bullets(k.ends)}

## Open in the source: a question is right

${k.open.map((o) => `- **${o.id}** ${o.question} (${o.whyItMatters})`).join("\n")}

## Minimum paths

${k.paths.map((p, i) => `${i + 1}. ${p}`).join("\n")}
`;
if (process.argv[1]?.endsWith("key.mjs"))
  await Promise.all(
    process.argv.slice(2).map(async (id) => {
      const dir = `${ROOT}/scenarios/${id}`;
      if (existsSync(`${dir}/key.json`)) return console.log(`${id}: has a key`);
      const k = await ask({
        label: `key ${id}`,
        tier: "big",
        effort: "high",
        schema,
        prompt: prompt(read(dir, "source.md")),
      });
      write(`${dir}/key.json`, k);
      write(`${dir}/expectations.md`, expectations(k));
      console.log(
        id,
        Object.entries(k)
          .map(([n, l]) => `${n} ${l.length}`)
          .join(", "),
      );
    }),
  );
