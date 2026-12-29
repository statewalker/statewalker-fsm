#!/usr/bin/env node
// judge-play.mjs <tag> <scenario>…: a fresh strong reader checks each played case's log against the facts the key gives
// it, and each message: the right person, the right time, what it had to say. Writes judged.json beside the log.
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { ask, list, obj, ROOT, read, readJson, SCRATCH, text, write } from "./agent.mjs";

const bool = { type: "boolean" };
const schema = obj({
  facts: list(
    obj({
      n: { type: "integer" },
      verdict: { type: "string", enum: ["held", "broken", "not reached"] },
      why: text,
    }),
  ),
  missing: list(obj({ to: text, what: text, when: text, grave: bool })),
  wrong: list(
    obj({
      when: text,
      to: text,
      what: text,
      grave: bool,
      cause: { type: "string", enum: ["the machine", "the person's script"] },
    }),
  ),
  endRight: bool,
  end: text,
});
const [tag, ...ids] = process.argv.slice(2);
for (const sc of ids)
  await Promise.all(
    readdirSync(join(ROOT, "plays", tag, sc)).map(async (id) => {
      const dir = join(ROOT, "plays", tag, sc, id);
      const log = readJson(dir, "log.json");
      if (existsSync(join(dir, "judged.json")) || log.at(-1)?.kind !== "end") return;
      const c = readJson(ROOT, "scenarios", sc, "key.json").cases.find((x) => x.id === id);
      const m = readJson(SCRATCH, "lib", tag, sc, "model.json");
      const lines = log
        .map(
          (e) =>
            `[${new Date(e.at).toISOString().slice(0, 16)}] ${e.kind.toUpperCase()}${e.to ? ` ${e.from} → ${e.person ?? e.to}` : e.from ? ` ${e.from}` : ""}: ${e.text.slice(0, 2600)}`,
        )
        .join("\n\n");
      const r = await ask({
        label: `judge play ${tag} ${sc} ${id.slice(0, 2)}`,
        tier: "big",
        effort: "medium",
        schema,
        prompt: `A machine ran a process for its participants. Judge from the log what it did.

<process>
${read(ROOT, "scenarios", sc, "source.md")}
</process>

<settled-by-its-owner>
${(m.answers ?? []).map((a) => `- ${a.question ?? m.questions?.find((q) => q.id === a.id)?.question ?? a.id}: ${a.answer}`).join("\n")}
</settled-by-its-owner>

<case>
${c.given}
${c.people.map((p) => `- ${p.who} (${p.role}): ${p.script}`).join("\n")}
${c.events.map((e) => `- ${e.at}, unasked, ${e.from}: ${e.says}`).join("\n")}
</case>

In the log, MESSAGE is a form the machine showed to a person (they see nothing else of it), REPLY an answer it took, LATE one whose form was closed, REFUSED one the form did not take, SILENT somebody who never answers, FILE a document the machine wrote (no one is sent it unless a message shows it), END how the machine says it ended. The people act by a script; what they do is not the machine's fault.

<log>
${lines}
</log>

- \`facts\`: each of these: held, broken, or not reached (the run never came to it), with the time and line in \`why\`.
${c.facts.map((f, i) => `  ${i + 1}. ${f}`).join("\n")}
- \`missing\`: what a participant had to be told or asked by the process and never was, or far too late; \`when\` it was due.
- \`wrong\`: messages to the wrong person, at the wrong time, untrue, or asked again for nothing; and what somebody said that was lost. \`cause\`: the machine, or a slip of the acted people.
- \`endRight\`: whether the case ended as it had to; \`end\`: one sentence. Empty lists are good answers. \`grave\`: it changed the outcome, or somebody acted or would act on something untrue or unknown.`,
      });
      write(join(dir, "judged.json"), r);
      console.log(
        `${tag} ${sc} ${id}: ${r.facts.filter((f) => f.verdict === "held").length}/${c.facts.length} held, missing ${r.missing.length} (${r.missing.filter((x) => x.grave).length} grave), wrong ${r.wrong.length} (${r.wrong.filter((x) => x.grave).length}), end ${r.endRight ? "right" : "wrong"}: ${r.end}`,
      );
    }),
  );
