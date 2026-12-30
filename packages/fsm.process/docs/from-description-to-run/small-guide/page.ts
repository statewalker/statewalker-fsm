// The lead's page of a case: what to settle, what to send, what is late, what we wait for, and where the case is.
import { when, whyText } from "./agents.ts";
import type { Json } from "./guide.ts";
import { planText } from "./plan.ts";
import { dueAt, factOf, isOwed, planOf, type Records, stageOf } from "./shared/rules.ts";

type Row = { id: string; title: string; words?: string; more?: string; do: string };
export type Page = {
  name: string;
  settle: Row[];
  send: Row[];
  late: Row[];
  waiting: Row[];
  where: Row[];
  nothing: Row[];
  settled: Row[];
};

export function pageOf(r: Records, now: number): Page {
  const plan = planOf(r);
  const desk = Object.entries<Json>(r.desk).filter(([, d]) => !d.closed);
  const said = (d: Json) =>
    d.n && r.inbox[d.n]?.text
      ? `${d.from}, ${when(r.inbox[d.n].at)}: ${r.inbox[d.n].text}`
      : undefined;
  const guess = (l: Json) =>
    !l
      ? ""
      : l.kind === "fact"
        ? `${l.fact} = ${l.value}: ${factOf(plan, l.fact)?.says ?? "not in the plan"}`
        : `${l.kind}: ${l.what ?? ""}`;
  return {
    name: plan.name,
    settle: desk
      .filter(([, d]) => ["unclear", "rounds", "close", "stuck"].includes(d.kind))
      .map(([id, d]) => ({
        id,
        title:
          d.kind === "close"
            ? `Close the case? ${d.why}`
            : d.kind === "stuck"
              ? `${d.why} These storylines wait: ${d.waiting}. How does it go on?`
              : d.kind === "rounds"
                ? `${d.why}. How does it go on?`
                : `"${d.line.sentence}"`,
        words: said(d),
        more: d.line ? `Proposed: ${guess(d.line)}. Not clear by itself: ${d.why}` : undefined,
        do:
          d.kind === "close"
            ? `close ${id}, or keep ${id}`
            : `settle ${id} <fact=value …>, or settle ${id} for nothing`,
      })),
    send: Object.entries<Json>(r.drafts)
      .filter(([, d]) => d.ready && !d.is)
      .map(([id, d]) => ({
        id,
        title: `To ${d.to}`,
        words: d.text,
        more: whyText(r, id, now),
        do: `send ${id}, or drop ${id}`,
      })),
    late: desk
      .filter(([, d]) => d.kind === "late")
      .map(([id, d]) => ({
        id,
        title: `${d.who}: ${d.what}`,
        more: d.why,
        do: `settle ${id} <fact=value …>`,
      })),
    waiting: Object.keys(r.owed)
      .filter((o) => isOwed(r, o) && !r.owed[o].handed)
      .map((o) => {
        const due = dueAt(r, o);
        return {
          id: o,
          title: `${r.owed[o].who}: ${r.owed[o].what}`,
          more: due ? `until ${when(due)}${due < now ? " (late)" : ""}` : "not asked yet",
          do: "",
        };
      }),
    where: Object.entries<Json>(r.lines).map(([id, l]) => ({
      id,
      title: `${id}: ${l.is === "over" ? "over" : `${l.stage}${l.is === "waiting" ? " (not begun)" : ""}`}`,
      more: stageOf(plan, id, l.stage)?.goal,
      do: "",
    })),
    nothing: desk
      .filter(([, d]) => d.kind === "nothing")
      .map(([id, d]) => ({
        id,
        title: said(d) ?? "",
        do: `settle ${id} if something follows after all`,
      })),
    settled: Object.entries<Json>(r.facts)
      .filter(([, f]) => !f.gone)
      .map(([id, f]) => ({
        id,
        title: `${id} = ${f.value}`,
        words: f.sentence ? `${f.by}, ${when(f.at)}: "${f.sentence}"` : `the lead, ${when(f.at)}`,
        do: "",
      })),
  };
}
const PARTS: [keyof Page, string][] = [
  ["settle", "To settle"],
  ["send", "To send"],
  ["late", "Late"],
  ["waiting", "Waiting for"],
  ["where", "Where the case is"],
  ["settled", "Settled"],
  ["nothing", "Read, and nothing follows"],
];
export const pageText = (p: Page) =>
  `${p.name}\n${PARTS.filter(([k]) => p[k].length)
    .map(
      ([k, t]) =>
        `\n${t.toUpperCase()}\n${(p[k] as Row[]).map((x) => [`- ${x.title}`, x.words, x.more, x.do && `> ${x.do}`].filter(Boolean).join("\n  ")).join("\n")}\n`,
    )
    .join("")}`;

const esc = (s = "") => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
export const pageHtml = (r: Records, now: number) => {
  const p = pageOf(r, now);
  const row = (x: Row) =>
    `<article><h3>${esc(x.title)}</h3>${x.words ? `<blockquote>${esc(x.words)}</blockquote>` : ""}${x.more ? `<p>${esc(x.more)}</p>` : ""}${x.do ? `<code>${esc(x.do)}</code>` : ""}</article>`;
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(p.name)}</title>
<style>body{font:16px/1.5 system-ui;max-width:52rem;margin:2rem auto;padding:0 1rem;color:#1d2430;background:#fff}h1{font-size:1.5rem}h2{font-size:1.1rem;margin:2rem 0 .5rem}h3{font-size:1rem;margin:0}article{border-top:1px solid #d9dee6;padding:.7rem 0}blockquote{margin:.4rem 0;padding-left:.8rem;border-left:3px solid #9fb3cc;white-space:pre-wrap}p{margin:.3rem 0;color:#4a5566;white-space:pre-wrap}code{font-size:.85rem;color:#4a5566}.none{color:#4a5566}pre{white-space:pre-wrap;font:14px/1.5 system-ui}</style>
<h1>${esc(p.name)}</h1><p>${esc(when(now))}</p>${PARTS.map(([k, t]) => `<h2>${t} (${p[k].length})</h2>${(p[k] as Row[]).map(row).join("") || '<p class="none">Nothing.</p>'}`).join("")}<h2>The plan</h2><details><summary>Show</summary><pre>${esc(planText(planOf(r)))}</pre></details></html>`;
};
