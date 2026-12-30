// prepare.ts <case folder>: once for each case, the same for every play: who of its people has which role of the plan
// (cast.json), and what somebody writes unasked at the start (opening.json).
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { when } from "../../small-guide/agents.ts";
import { ask, list, obj, text } from "../../small-guide/ask.ts";
import type { Json } from "../../small-guide/guide.ts";

const at = resolve(process.argv[2] as string);
const c = JSON.parse(readFileSync(join(at, "case.json"), "utf8"));
const plan = JSON.parse(readFileSync(join(at, "../plan.json"), "utf8"));
if (!existsSync(join(at, "cast.json"))) {
  const { cast } = await ask({
    label: "prepare: cast",
    system: "You give the people of a case their roles in the plan of a process.",
    schema: obj({
      cast: list(
        obj({
          who: text,
          roles: list({ type: "string", enum: plan.roles.map((r: Json) => r.id) }),
        }),
      ),
    }),
    prompt: `Roles of the plan:\n${plan.roles.map((r: Json) => `- ${r.id} (${r.name}): ${r.does}`).join("\n")}\n\nPeople of the case, with what they are:\n${c.people.map((p: Json) => `- ${p.who} (${p.role})`).join("\n")}\n\nGive each person every role they fill by what they are, mostly one; none if none fits.`,
  });
  const all: Json = Object.fromEntries(
    c.people.map((p: Json) => [
      p.who,
      { roles: cast.find((x: Json) => x.who === p.who)?.roles ?? [] },
    ]),
  );
  for (const r of plan.roles)
    if (!Object.values<Json>(all).some((x) => x.roles.includes(r.id)))
      all[r.name] = { roles: [r.id] };
  writeFileSync(join(at, "cast.json"), `${JSON.stringify(all, null, 1)}\n`);
}
if (!existsSync(join(at, "opening.json"))) {
  const { messages } = await ask({
    label: "prepare: opening",
    system: "You play the people of a story, exactly by their scripts.",
    schema: obj({
      messages: list(
        obj({ from: { type: "string", enum: c.people.map((p: Json) => p.who) }, at: text, text }),
      ),
    }),
    prompt: `${c.people.map((p: Json) => `- **${p.who}** (${p.role}): ${p.script}`).join("\n")}\n\nGiven: ${c.given}\n\nIt is ${when(Date.parse(c.start))}. Who writes to the coordinator at the very start, without having been asked, because the script or what is given says so? Usually one person, or nobody. Leave out what they only do when asked, and later events. \`text\`: their message in their own words, with all they know from what is given.`,
  });
  writeFileSync(join(at, "opening.json"), `${JSON.stringify(messages, null, 1)}\n`);
}
console.log(
  readFileSync(join(at, "cast.json"), "utf8"),
  readFileSync(join(at, "opening.json"), "utf8"),
);
