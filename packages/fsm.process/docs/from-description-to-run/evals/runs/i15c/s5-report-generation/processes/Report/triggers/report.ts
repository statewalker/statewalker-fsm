// Report's triggers: one per leaf, named as the state.
import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };
type Job = { status: string; outcome?: { status: string; event?: string } };
type Plan = { title: string; sections: { heading: string; bullets: string[] }[] };

const lines = (s: unknown) => String(s ?? "").split("\n").map((l) => l.trim()).filter(Boolean);
const plain = (s: unknown) => String(s ?? "").replace(/\s+/g, " ").trim();

// Parses outline.md: "# Title", then "## Heading" with "- bullet" lines. Problems are an array (P2).
function parseOutline(text: string, questions: number): { plan: Plan; problems: string[] } {
  const plan: Plan = { title: "", sections: [] };
  const problems: string[] = [];
  for (const raw of text.split("\n")) {
    const l = raw.trim();
    if (/^# /.test(l)) { if (!plan.title) plan.title = l.slice(2).trim(); else problems.push("outline.md has more than one # title"); }
    else if (/^## /.test(l)) plan.sections.push({ heading: l.slice(3).trim(), bullets: [] });
    else if (/^[-*] /.test(l) && plan.sections.length) plan.sections[plan.sections.length - 1].bullets.push(l.slice(2).trim());
  }
  if (!plan.title) problems.push("outline.md has no # title line");
  if (plan.sections.length !== questions) problems.push(`outline.md has ${plan.sections.length} ## sections for ${questions} questions`);
  plan.sections.forEach((s, i) => {
    if (!s.heading) problems.push(`section ${i + 1} has an empty heading`);
    if (s.bullets.length < 2 || s.bullets.length > 3) problems.push(`section ${i + 1} ("${s.heading}") has ${s.bullets.length} bullets, not two or three`);
  });
  return { plan, problems };
}

// Asked until given: 1 to 8 questions, one per line.
export const Brief = observe({ watch: ["form:brief"] }, (d) => {
  const r = d.get("form:brief") as Request | undefined;
  if (r?.status === "declined") return { event: "abandoned", assign: { status: "abandoned" } };
  if (r?.status !== "answered") return undefined;
  const v = r.answer?.value ?? {};
  const questions = lines(v.questions);
  const subject = plain(v.subject), audience = plain(v.audience);
  if (!subject || !audience) return { event: "unusable", assign: { note: "Give the subject and the audience." } };
  if (questions.length < 1 || questions.length > 8)
    return { event: "unusable", assign: { note: `Give one to eight questions, one per line (you gave ${questions.length}).` } };
  return { event: "briefed", assign: { brief: { subject, audience, questions }, note: "" } };
});

// The assistant's outline: every fact checked; after the requester's comments, an unchanged outline is no revision.
// Bounded: `checkFailed` on the third failed check (tries reset when the requester sends the outline back).
export const Outline = observe({ watch: ["file:/outline.md", "var:brief", "var:tries", "var:lastOutline", "var:feedback"] }, (d) => {
  const text = String(d.get("file:/outline.md") ?? "");
  const brief = d.get("var:brief") as { questions: string[] } | undefined;
  const { plan, problems } = parseOutline(text, brief?.questions?.length ?? 0);
  const last = d.get("var:lastOutline") as string | undefined;
  if (d.get("var:feedback") && last !== undefined && plain(last) === plain(text)) problems.push("outline.md is unchanged after the requester's comments");
  if (!problems.length) return { event: "outlined", assign: { plan, lastOutline: text } };
  const tries = Number(d.get("var:tries") ?? 0) + 1;
  const reason = `Check: ${problems.join("; ")}.`;
  return tries >= 3 ? { event: "checkFailed", facts: { reason } } : { event: "revise", facts: { reason }, assign: { tries } };
});

// An approval: reject = sent back with its comment; decline = cancelled.
export const OutlineReview = observe({ watch: ["form:outline"] }, (d) => {
  const r = d.get("form:outline") as Request | undefined;
  if (r?.status === "declined") return { event: "abandoned", assign: { status: "abandoned" } };
  const v = r?.answer?.value;
  if (!v) return undefined;
  if (v.decision === "approve") return { event: "outlineApproved", assign: { feedback: "" } };
  const comment = plain(v.comment) || "Revise the outline.";
  return { event: "sendBack", facts: { reason: comment }, assign: { feedback: comment, tries: 0 } };
});

// The join: this round's keys all done; a failed child routes `childFailed` before.
export const Sections = observe({ watch: ["job:*", "var:pending"] }, (d) => {
  const keys = (d.get("var:pending") as string[] | undefined) ?? [];
  return keys.length && keys.every((k) => (d.get(`job:${k}`) as Job | undefined)?.status === "done") ? "written" : undefined;
});

export const Collect = observe({ watch: ["var:collected"] }, (d) => (d.get("var:collected") ? "collected" : undefined));

// Intro and conclusion sit under ## headings in report.md: no # or ## heading of their own.
export const Frame = observe({ watch: ["file:/intro.md", "file:/conclusion.md", "var:frameTries"] }, (d) => {
  const problems: string[] = [];
  for (const f of ["intro.md", "conclusion.md"]) {
    const t = String(d.get(`file:/${f}`) ?? "");
    if (!t.trim()) problems.push(`${f} is empty`);
    else if (/^#{1,2}\s/m.test(t)) problems.push(`${f} has a # or ## heading`);
  }
  if (!problems.length) return "framed";
  const tries = Number(d.get("var:frameTries") ?? 0) + 1;
  const reason = `Check: ${problems.join("; ")}.`;
  return tries >= 3 ? { event: "checkFailed", facts: { reason } } : { event: "revise", facts: { reason }, assign: { frameTries: tries } };
});

export const Assemble = observe({ watch: ["var:assembled"] }, (d) => (d.get("var:assembled") ? "assembled" : undefined));

// Final approval: approve, or changes naming outline sections (numbers or headings), re-asked when none matches.
export const FinalReview = observe({ watch: ["form:final", "var:plan"] }, (d) => {
  const r = d.get("form:final") as Request | undefined;
  if (r?.status === "declined") return { event: "abandoned", assign: { status: "abandoned" } };
  const v = r?.answer?.value;
  if (!v) return undefined;
  if (v.decision === "approve") return { event: "approved", assign: { decision: "approve", note: "" } };
  const plan = d.get("var:plan") as Plan;
  const names = String(v.sections ?? "").split(/[\n,]/).map((s) => s.trim()).filter(Boolean);
  const redo: number[] = [];
  const unknown: string[] = [];
  for (const n of names) {
    const byNumber = /^\d+$/.test(n) ? Number(n) : NaN;
    const i = byNumber >= 1 && byNumber <= plan.sections.length ? byNumber : plan.sections.findIndex((s) => s.heading.toLowerCase() === n.toLowerCase()) + 1;
    if (i >= 1) { if (!redo.includes(i)) redo.push(i); } else unknown.push(n);
  }
  if (!redo.length || unknown.length) {
    const note = unknown.length ? `Not a section of the outline: ${unknown.join(", ")}.` : "Name the sections to change.";
    return { event: "unusable", assign: { note } };
  }
  return { event: "changes", assign: { decision: "changes", redo: redo.sort((a, b) => a - b), requested: plain(v.comments), note: "", frameTries: 0 } };
});
