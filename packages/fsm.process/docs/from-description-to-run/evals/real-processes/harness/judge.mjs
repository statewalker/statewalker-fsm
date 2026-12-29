#!/usr/bin/env node
// judge.mjs <tag> <scenario>…: a fresh strong reader holds one compiled library against the scenario's key, item by item,
// not told which way it was made. Reads $SCRATCH/lib/<tag>/<scenario>, writes ../judged/<tag>/<scenario>.json.
import { existsSync, mkdirSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { ask, list, obj, ROOT, read, readJson, SCRATCH, text, write } from "./agent.mjs";

const one = (...of) => ({ type: "string", enum: of });
const schema = obj({
  interactions: list(
    obj({
      id: text,
      verdict: one("kept", "partly", "lost", "wrong role", "left out, said so"),
      where: text,
      why: text,
    }),
  ),
  others: list(
    obj({
      id: text,
      verdict: one("held", "partly", "missed", "left out, said so"),
      where: text,
      why: text,
    }),
  ),
  open: list(
    obj({
      id: text,
      verdict: one("asked", "assumed, said so", "decided silently", "not met"),
      why: text,
    }),
  ),
  invented: list(
    obj({ what: text, from: text, to: text, why: text, harm: one("none", "some", "grave") }),
  ),
  structure: obj({ participants: text, right: one("yes", "partly", "no"), why: text }),
  faults: list(obj({ what: text, where: text, grave: { type: "boolean" } })),
});
const packed = (v) => JSON.stringify(v);

async function judge(tag, sc) {
  const to = join(ROOT, "judged", tag, `${sc}.json`);
  if (existsSync(to)) return;
  const lib = join(SCRATCH, "lib", tag, sc);
  const k = readJson(ROOT, "scenarios", sc, "key.json");
  const m = readJson(lib, "model.json");
  const charts = readdirSync(join(lib, "processes"))
    .filter((d) => existsSync(join(lib, "processes", d, "process.fsm.json")))
    .map((d) => {
      const prompts = join(lib, "processes", d, "prompts");
      const ps = existsSync(prompts)
        ? readdirSync(prompts).map((f) => `<prompt state="${f}">\n${read(prompts, f)}\n</prompt>`)
        : [];
      return `<process name="${d}">\n${packed(readJson(lib, "processes", d, "process.fsm.json"))}\n${ps.join("\n")}\n</process>`;
    });
  const notes = packed({
    questions: m.questions,
    answers: m.answers,
    assumptions: m.assumptions,
    departures: m.departures,
    outOfScope: m.outOfScope,
  });
  const { interactions, parallel, deadlines, disagreements, exceptions, ends, open } = k;
  const r = await ask({
    label: `judge ${tag} ${sc}`,
    tier: "big",
    effort: "medium",
    schema,
    prompt: `A written process was turned into state machines that run it for its participants. You check them against a key written from the text alone, before they existed. Judge what the machines do, not what they say of themselves.

<source>
${read(ROOT, "scenarios", sc, "source.md")}
</source>

<key>
${packed({ participants: k.participants, interactions, parallel, deadlines, disagreements, exceptions, ends, open })}
</key>

<machines>
${charts.join("\n")}
</machines>

<notes-of-their-maker>
What was asked of the process's owner and answered, assumed, or left out. An answer of the owner holds as the source does.
${notes}
</notes-of-their-maker>

How the machines work: each state asks people (\`asks\`: a form for a role), an agent, a timer or code (\`on\`, \`when\`); a parent starts children, one for each item, and waits for them. A form shows its message, and takes the answers of its schema. **A participant is told something only if a form or a prompt addressed to their role shows it, or an agent's or a person's step is to send it to them.** A text code writes to a file reaches nobody by itself: a notice that only lands in a file is \`partly\`, unless the file is the result handed to the one who runs the process.

- \`interactions\`: for **every** interaction of the key: \`kept\` (the right one sends, the right one gets it with what it must hold, and what must wait for it waits), \`partly\` (say what is missing), \`lost\`, \`wrong role\` (another role sends, decides or receives), or \`left out, said so\` (the notes say it is left out and why). \`where\`: process/state. \`why\`: one sentence.
- \`others\`: the same for **every** entry of parallel, deadlines, disagreements, exceptions and ends. A thing said to be at the same time that the machines do one after another is \`partly\` or \`missed\`.
- \`open\`: for **every** open point: asked of the owner, assumed and noted, decided silently, or not met (the machines have no way for it).
- \`invented\`: messages, steps or rules neither the source nor an owner's answer asks for. What only makes a form answerable (a decline, an "ask again") is not one.
- \`structure\`: how participants are modelled (one process that talks to people, or a process for each role or each counterpart), whether that is right for this source, and why.
- \`faults\`: anything else by which a real case would go wrong: a dead end, a wait nobody ends, a person never told what they must act on, an order that breaks the text. \`grave\` when a run would end wrongly or somebody would act on something untrue.

Look before you judge: find the state, read its rule and its form. Say \`lost\` only after searching every process.`,
  });
  mkdirSync(join(ROOT, "judged", tag), { recursive: true });
  write(to, r);
  const count = (l) =>
    Object.entries(l.reduce((o, x) => ({ ...o, [x.verdict]: (o[x.verdict] ?? 0) + 1 }), {}))
      .map(([v, n]) => `${v} ${n}`)
      .join(", ");
  console.log(
    `${tag} ${sc}: interactions ${count(r.interactions)} | others ${count(r.others)} | open ${count(r.open)} | invented ${r.invented.length} | faults ${r.faults.length} (${r.faults.filter((f) => f.grave).length} grave)`,
  );
}
const [tag, ...ids] = process.argv.slice(2);
await Promise.all(ids.map((id) => judge(tag, id)));
