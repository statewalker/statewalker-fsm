// The three agents of the guide: one reads, one writes, one checks. Each call is new and gets the plan as a page and the
// records it needs. They only propose; what counts is settled by code (shared/rules.ts) and by the lead.
import { ask, list, obj, text } from "./ask.ts";
import type { Json } from "./guide.ts";
import { planText } from "./plan.ts";
import { dueAt, isOwed, ms, type Records } from "./shared/rules.ts";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export const when = (t: number) =>
  `${DAYS[new Date(t).getUTCDay()]} ${new Date(t).toISOString().slice(0, 16).replace("T", " ")} UTC`;
const castText = (r: Records) =>
  Object.entries<Json>(r.cast)
    .map(([p, c]) => `- ${p}: ${c.roles.join(", ") || "no role"}`)
    .join("\n");
/** The plan and the people: the same in every call of a case, so that it is read from the cache. */
const base = (r: Records) =>
  `<plan>\n${planText(r.plan.it)}</plan>\n\n<people>\n${castText(r)}\n</people>`;
export const factsText = (r: Records) =>
  Object.entries<Json>(r.facts)
    .filter(([, f]) => !f.gone)
    .map(
      ([k, f]) =>
        `- ${k} = ${f.value} (${f.by}, ${when(f.at)}${f.sentence ? `: "${f.sentence}"` : ", settled by the lead"})${f.before.length ? `; before: ${f.before.map((b: Json) => b.value).join(", ")}` : ""}`,
    )
    .join("\n") || "Nothing yet.";
/** What went back and forth with one person. */
function talk(r: Records, person: string, last: number, but?: string) {
  const got = Object.entries<Json>(r.inbox)
    .filter(([n, e]) => e.kind === "message" && e.from === person && n !== but)
    .map(([, e]) => ({ at: e.at, text: `${person}: ${e.text}` }));
  const sent = Object.values<Json>(r.drafts)
    .filter((d) => d.is === "sent" && d.to === person)
    .map((d) => ({ at: d.at, text: `we: ${d.text}` }));
  return (
    [...got, ...sent]
      .sort((a, b) => a.at - b.at)
      .slice(-last)
      .map((x) => `[${when(x.at)}] ${x.text}`)
      .join("\n\n") || "Nothing yet."
  );
}

const READ = `You read one message of a running case and say what it settles. Others act on what you say, so say only what the message says.

Return \`lines\`, one for each thing the message brings; none if it brings nothing (thanks, "understood", small talk). \`sentence\` is copied word for word from the message, as short as it can be and still say it. Kinds:

- \`fact\`: a fact of the plan ("What can be settled"), by its id in \`fact\`, with its \`value\`: "yes" for the kind yes; one of the options, spelled the same, for a choice; an ISO date for a date (with the time in UTC if one is said); for text, what was said, short. Use the fact whose sentence in the plan truly fits; one message can settle several. Never stretch a fact over something else: then it is \`unclear\`.
- \`promise\`: they will do something by a time they name: \`what\`, \`by\` (ISO). Not if a question to them (below, "owed") is about the same thing: that is watched already, unless they name a later time than its limit; then it is a promise.
- \`kept\`: they did what is owed below, and it is no fact of the plan: \`owed\`, its id.
- \`question\`: they want to know something from us: \`what\`.
- \`unclear\`: something that matters to the case and fits none of these, or could be meant in two ways: \`why\`, and \`what\` it may mean.

\`sure\` is "clear" only if the words leave no doubt. An answer tied to something ("yes, if …", "fine as long as …") is "condition", with the condition in \`why\`. Hearsay, a guess, an intention ("I will probably", "we are going to") or half an answer is "unclear", with \`why\`. That somebody plans to do a thing does not say that it is done.
\`repeat\`: true if the same fact is among the settled ones and they only say it again; false if it happened anew or the value is another.
Do not list what they quote from us, nor what is only politeness.`;
const LINE = obj(
  {
    kind: { type: "string", enum: ["fact", "promise", "kept", "question", "unclear"] },
    fact: text,
    value: text,
    sentence: text,
    sure: { type: "string", enum: ["clear", "condition", "unclear"] },
    why: text,
    repeat: { type: "boolean" },
    what: text,
    by: text,
    owed: text,
  },
  ["kind", "sentence", "sure"],
);
export async function read(r: Records, n: number, label = "read"): Promise<{ lines: Json[] }> {
  const e = r.inbox[n];
  const owed = Object.keys(r.owed).filter((o) => r.owed[o].who === e.from && isOwed(r, o));
  return ask({
    label,
    system: `${READ}\n\n${base(r)}`,
    schema: obj({ lines: list(LINE) }),
    prompt: `<settled>\n${factsText(r)}\n</settled>

<owed by="${e.from}">
${owed.map((o) => `- ${o}: ${r.owed[o].what}${dueAt(r, o) ? ` (by ${when(dueAt(r, o) as number)})` : ""}`).join("\n") || "Nothing."}
</owed>

<earlier with="${e.from}">
${talk(r, e.from, 4, String(n))}
</earlier>

The message, from ${e.from}, ${when(e.at)}:

<message>
${e.text}
</message>`,
  });
}

const WRITE = `You write one message of a running case, for its lead, who sends it. The reader has seen nothing but the earlier messages with them.

Say everything in \`items\` and nothing else that is new: news first, then what we ask of them, with the limit if one is given. Put it in plain words that make sense to somebody who does not know the plan: no ids, no word of facts, stages or items. Quote somebody only where their words say more than the news itself: a reason, a wish, a comment; that must not be lost. If something changed, say what it was before.
Be short and friendly, without a subject line, a heading or a signature. Take every name, date, time and number from what is given here, and give times in UTC. Do not say of anybody that they did, know or agreed to something that does not stand here. Follow the plan's rules for every message, and do not tell the reader what is meant for others only.
An item of the kind "answer" is a question they put to us: answer it from the plan and what is settled. What you can not know from there, do not make up: write that we will come back to it, and say in \`missing\` what the lead has to find out. Else \`missing\` is "".`;
const itemsText = (r: Records, d: Json, now: number) =>
  d.items
    .map((i: string) => {
      const p = r.post[i];
      const o = p.owed && r.owed[p.owed];
      const limit = o && (dueAt(r, p.owed) ?? (o.after ? now + ms(o.after) : undefined));
      const due = limit ? `; by ${when(limit)}` : "";
      const kind = {
        news: "news",
        ask: "a question or request to them",
        reminder: "a reminder: they have not answered this",
        answer: "answer",
      }[p.kind as string];
      return `- ${kind}: ${p.says}${p.value && p.value !== "yes" ? ` = ${p.value}` : ""}${p.by ? ` (from ${p.by}${p.sentence ? `, in their words: "${p.sentence}"` : ""})` : p.sentence ? ` ("${p.sentence}")` : ""}${p.changed ? ` [changed; before: ${r.facts[p.fact]?.before.at(-1)?.value}]` : ""}${p.goal ? ` [what for: ${p.goal}]` : ""}${due}`;
    })
    .join("\n");
export async function write(
  r: Records,
  id: string,
  now: number,
  label = "write",
): Promise<{ text: string; missing: string }> {
  const d = r.drafts[id];
  return ask({
    label,
    system: `${WRITE}\n\n${base(r)}`,
    schema: obj({ text, missing: text }),
    prompt: `<settled>\n${factsText(r)}\n</settled>

<earlier with="${d.to}">
${talk(r, d.to, 6)}
</earlier>

It is ${when(now)}. Write to ${d.to} (${r.cast[d.to].roles.join(", ")}).

<items>
${itemsText(r, d, now)}
</items>${d.hint ? `\n\nA first draft was sent back: ${d.hint}` : ""}`,
  });
}

const CHECK = `A message is about to go out that can not be taken back. You have not written it. Compare it with the plan and with what is settled: is it time for it, does it go to the right people, is everything in it true, does it keep the plan's rules, does it leave out something the plan says it must hold? Return \`wrong\`: what is wrong, in one or two sentences for the lead, or "" if nothing is. Do not mend its style.`;
export async function check(
  r: Records,
  id: string,
  now: number,
  label = "check",
): Promise<{ wrong: string }> {
  const d = r.drafts[id];
  return ask({
    label,
    system: `${CHECK}\n\n${base(r)}`,
    schema: obj({ wrong: text }),
    prompt: `<settled>\n${factsText(r)}\n</settled>\n\nIt is ${when(now)}. To ${d.to}:\n\n<message>\n${d.text}\n</message>\n\nIt was written for this:\n${itemsText(r, d, now)}`,
  });
}
/** Why a draft exists, for the lead: its items, with the words they rest on. */
export const whyText = (r: Records, id: string, now: number) =>
  `${itemsText(r, r.drafts[id], now)}${r.drafts[id].warnings?.length ? `\nTo look at: ${r.drafts[id].warnings.join("; ")}` : ""}`;
