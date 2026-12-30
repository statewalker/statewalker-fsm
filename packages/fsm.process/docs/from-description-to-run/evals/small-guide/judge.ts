// judge.ts <case folder> <play> [nth]: a fresh strong reader checks a play against the facts of its key and each message in it. It is
// not told which side played, and does not see what the lead changed: both are left out of the log. judged-<nth>.json.
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { when } from "../../small-guide/agents.ts";
import { ask, list, obj, text } from "../../small-guide/ask.ts";
import type { Json } from "../../small-guide/guide.ts";

const [folder, play, nth = "1"] = process.argv.slice(2) as [string, string, string];
const at = resolve(folder);
const json = (...p: string[]) => JSON.parse(readFileSync(join(at, ...p), "utf8"));
const c = json("case.json");
const plan = json("../plan.json");
const log = json("plays", play, "log.json");
/** UNTIL=<ISO>: judged only as far as that, for plays of which one was cut off. */
const until = process.env.UNTIL ? Date.parse(process.env.UNTIL) : undefined;
const lines = log
  .filter((e: Json) => ["message", "reply", "end"].includes(e.kind) && !(until && e.at > until))
  .map((e: Json) =>
    e.kind === "end"
      ? `[${when(e.at)}] END: ${plan.ends.find((x: Json) => x.id === e.text)?.says ?? e.text}`
      : `[${when(e.at)}] ${e.from} → ${e.to}: ${e.text}`,
  )
  .join("\n\n");
const bool = { type: "boolean" };
const r = await ask({
  label: `judge ${play} ${folder}`,
  tier: "big",
  effort: "medium",
  system:
    "You judge how a coordinator led people through a process. You are exact and fair: you report what the log shows, not what might have been.",
  schema: obj({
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
        cause: { type: "string", enum: ["the coordinator", "the acted people"] },
      }),
    ),
    endRight: bool,
    end: text,
  }),
  prompt: `<process>
${readFileSync(join(at, "../source.md"), "utf8")}
</process>

<settled-by-its-owner>
${json("../answers.json")
  .map((a: Json) => `- ${a.question}: ${a.answer}`)
  .join("\n")}
</settled-by-its-owner>

<case>
${c.given}
${c.people.map((p: Json) => `- ${p.who} (${p.role}): ${p.script}`).join("\n")}
${c.events.map((e: Json) => `- ${e.at}, unasked, ${e.from}: ${e.says}`).join("\n")}
</case>

The coordinator only writes messages; the work is done by the people, who act by a script. What they do by it is not the coordinator's fault. People whom the case does not list are played as ordinary holders of their role.

<log>
${lines}
</log>
${until ? `\nThe log was taken at ${when(until)}, while the case was still running. Judge only what was due by then: what comes later is "not reached" and not missing, and \`endRight\` means that the case was on its right way.\n` : ""}
- \`facts\`: each of these: held, broken, or not reached (the case never came to it), with the time and line in \`why\`.
${c.facts.map((f: string, i: number) => `  ${i + 1}. ${f}`).join("\n")}
- \`missing\`: what somebody had to be told or asked by the process and never was, or far too late; \`when\` it was due.
- \`wrong\`: messages of the coordinator to the wrong person, at the wrong time, untrue, or asked again for nothing; and what somebody said that was lost. \`cause\`: the coordinator, or a slip of the acted people.
- \`endRight\`: whether the case ended as it had to; \`end\`: one sentence. Empty lists are good answers. \`grave\`: it changed the outcome, or somebody acted or would act on something untrue or unknown.`,
});
writeFileSync(join(at, "plays", play, `judged-${nth}.json`), `${JSON.stringify(r, null, 1)}\n`);
const mine = r.wrong.filter((x: Json) => x.cause === "the coordinator");
const grave = (xs: Json[]) => xs.filter((x) => x.grave).length;
console.log(
  `${folder} ${play}: ${r.facts.filter((f: Json) => f.verdict === "held").length}/${c.facts.length} held; missing ${r.missing.length} (${grave(r.missing)} grave), wrong ${mine.length} (${grave(mine)}); end ${r.endRight ? "right" : "WRONG"}: ${r.end}`,
);
process.exit(0);
