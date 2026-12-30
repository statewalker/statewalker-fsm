// fake.mjs: stands in for the model in a play (FAKE=<this file> SEED=<n> PLAN=<plan.json>): any answer that fits the
// question's schema, some of them odd. It costs nothing and says nothing about quality; it only shakes the program.
import { readFileSync } from "node:fs";

const plan = JSON.parse(readFileSync(process.env.PLAN, "utf8"));
let s = Number(process.env.SEED ?? 1);
const d = (n) => {
  s = (Math.imul(s ^ (s >>> 15), 2246822519) + 1013904223) | 0;
  return (s >>> 0) % n;
};
const pick = (xs) => xs[d(xs.length)];
const stages = plan.storylines.flatMap((l) => l.stages.map((x) => [l.id, x.id]));
const value = (f) =>
  f.kind === "choice"
    ? pick(f.options)
    : f.kind === "date"
      ? `2027-03-${String(1 + d(28)).padStart(2, "0")}${pick(["", "T16:00:00Z"])}`
      : f.kind === "text"
        ? `words ${d(9)}`
        : "yes";
const day = (o) => /(?:It is now|It is) \w+ (\d{4}-\d\d-\d\d) (\d\d:\d\d)/.exec(o.prompt);
let nth = 0;

function line(o) {
  const f = pick(plan.facts);
  const [l, stage] = pick(stages);
  const role = pick(plan.roles).id;
  const said = /<message[^>]*>\n([\s\S]*?)\n<\/message>/.exec(o.prompt)?.[1] ?? "";
  return {
    kind: pick(o.schema.properties.lines.items.properties.kind.enum),
    fact: f.id,
    value: value(f),
    of: "",
    to: pick([role, "nobody known"]),
    what: `something ${++nth}`,
    line: l,
    stage: pick([stage, "over"]),
    until: `2027-03-${String(1 + d(28)).padStart(2, "0")}`,
    by: pick(["", "2027-03-09"]),
    owed: "",
    sentence: said.split("\n")[0].slice(0, 80),
    sure: d(6) ? "clear" : "condition",
    repeat: !d(8),
    why: "",
  };
}
export async function answer(o) {
  await new Promise((ok) => setTimeout(ok, d(60)));
  const p = o.schema.properties;
  const at = day(o);
  const t = at ? Date.parse(`${at[1]}T${at[2]}:00Z`) : Date.parse("2027-03-01T09:00:00Z");
  if (p.replies)
    return {
      replies: Array.from({ length: pick([0, 1, 1, 2]) }, () => ({
        at: new Date(t + (1 + d(30)) * 6e5).toISOString(),
        text: `Word ${++nth} of mine.`,
      })),
      dropPlanned: !d(8),
    };
  if (p.withdraw) {
    const waits = [...o.prompt.matchAll(/^- draft (\S+),/gm)].map((m) => m[1]);
    return {
      messages: Array.from({ length: d(3) }, () => ({
        to: pick(p.messages.items.properties.to.enum),
        text: `Text ${++nth}.`,
        why: "so",
      })),
      withdraw: waits.filter(() => !d(3)),
      askLead: d(8) ? "" : "What now?",
      wakeAt: d(5) ? new Date(t + (d(50) - 2) * 36e5).toISOString() : "",
      ended: d(30) ? "" : "It is over.",
    };
  }
  if (p.answer) return { answer: "Go on." };
  if (p.lines) return { lines: Array.from({ length: d(4) }, () => line(o)), why: "so" };
  if (p.close) return { close: !d(3), why: "so" };
  if (p.do)
    return { do: d(9) ? "send" : "drop", text: d(5) ? "" : `Other words ${++nth}.`, why: "" };
  if (p.wrong) return { wrong: d(5) ? "" : "it is wrong" };
  if (p.missing) return { text: `Text ${++nth}.`, missing: "" };
  throw new Error(`no answer for ${Object.keys(p)}`);
}
