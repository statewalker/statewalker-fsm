// What the lead sees: what to do, and beside each draft what was said with that person so far.
import { when } from "../small-guide/agents.ts";
import { type Case, stateOf, talk, tally } from "./core.ts";

type Row = {
  title: string;
  words?: string;
  more?: string;
  before?: string;
  others?: string;
  do?: string;
};
/** The last words of everybody else: a draft often rests on them. */
const heard = (c: Case, but: string) =>
  talk(c.log.filter((e) => e.kind === "from" && e.from !== but).slice(-6));
export function pageOf(c: Case, now: number): [string, Row[]][] {
  const s = stateOf(c.log);
  if (s.closed) return [["The case is closed", []]];
  const gone = c.deleteBy && Date.parse(c.deleteBy) <= now;
  const parts: [string, Row[]][] = [
    ["Delete this folder", gone ? [{ title: `It was to be deleted by ${c.deleteBy}` }] : []],
    [
      "To answer",
      [
        ...s.questions.map((q) => ({
          title: "The agent asks",
          words: q.text,
          do: `answer ${q.id} "<words>"`,
        })),
        ...(s.ended
          ? [
              {
                title: "Is the case over?",
                words: s.ended.text,
                do: `close, or keep "<what is still to do>"`,
              },
            ]
          : []),
      ],
    ],
    [
      c.alongside ? "Proposed, not to be sent: compare" : "To send",
      s.drafts.map((d) => ({
        title: `To ${d.to} (${s.people[d.to]})`,
        words: d.text,
        more: `Why: ${d.why}`,
        before: talk(c.log, d.to) || "Nothing was said with them yet.",
        others: heard(c, d.to),
        do: c.alongside
          ? `mark ${d.id} same, or mark ${d.id} better|worse|grave "<why>"`
          : `send ${d.id}, or send ${d.id} "<your text>", or drop ${d.id} "<why>"`,
      })),
    ],
    [
      "Come back",
      [
        {
          title:
            s.wakeAt === undefined
              ? "When somebody writes"
              : `${s.wakeAt <= now ? "Now" : when(s.wakeAt)}, even if nobody writes`,
          do: "show",
        },
      ],
    ],
  ];
  return parts.filter(([, rows]) => rows.length);
}
export const reportText = (c: Case) => {
  const t = tally(c);
  const rows = (name: string, xs: { to?: string; text: string; note?: string }[]) =>
    xs.length
      ? `\n\n${name}\n${xs.map((x) => `- ${x.to ? `to ${x.to}: ` : ""}${x.text}${x.note ? `\n  why: ${x.note}` : ""}`).join("\n")}`
      : "";
  return `Proposals: ${t.proposals} (same ${t.same}, better ${t.better}, worse ${t.worse.length}, grave ${t.grave.length}; overtaken ${t.overtaken}, not marked yet ${t.unmarked})
Missed by the agent: ${t.missed}
Questions to the lead: ${t.questions}
Cost: $${t.usd} in ${t.looks} looks at the case${rows("GRAVE", t.grave)}${rows("WORSE", t.worse)}${rows("MISSED", t.missing)}`;
};
export const pageText = (c: Case, now: number) =>
  pageOf(c, now)
    .map(
      ([t, rows]) =>
        `${t.toUpperCase()}\n${rows.map((x) => [`- ${x.title}`, x.words, x.more, x.do && `> ${x.do}`].filter(Boolean).join("\n  ")).join("\n")}`,
    )
    .join("\n\n");

const esc = (s = "") => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
export const pageHtml = (c: Case, now: number) => {
  const name = esc(c.plan?.name ?? "A case");
  const row = (x: Row) =>
    `<article><h3>${esc(x.title)}</h3>${x.words ? `<blockquote>${esc(x.words)}</blockquote>` : ""}${x.more ? `<p>${esc(x.more)}</p>` : ""}${x.before ? `<details><summary>What was said with them before</summary><pre>${esc(x.before)}</pre></details>` : ""}${x.others ? `<details><summary>What others wrote last</summary><pre>${esc(x.others)}</pre></details>` : ""}${x.do ? `<code>${esc(x.do)}</code>` : ""}</article>`;
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${name}</title>
<style>body{font:16px/1.5 system-ui;max-width:52rem;margin:2rem auto;padding:0 1rem;color:#1d2430;background:#fff}h1{font-size:1.5rem}h2{font-size:1.1rem;margin:2rem 0 .5rem}h3{font-size:1rem;margin:0}article{border-top:1px solid #d9dee6;padding:.7rem 0}blockquote{margin:.4rem 0;padding-left:.8rem;border-left:3px solid #9fb3cc;white-space:pre-wrap}p,code,summary{color:#4a5566}p{margin:.3rem 0}code{font-size:.85rem}pre{white-space:pre-wrap;font:14px/1.5 system-ui}</style>
<h1>${name}</h1><p>${esc(when(now))}</p>${pageOf(c, now)
    .map(([t, rows]) => `<h2>${t}</h2>${rows.map(row).join("")}`)
    .join("")}<h2>Everything so far</h2><pre>${esc(talk(c.log))}</pre></html>`;
};
