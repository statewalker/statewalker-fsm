// Report's triggers: one per leaf, named as the state; only `observe` is imported from the engine.
import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { value?: any; reason?: string } };
type Job = { status: string; outcome?: { status: string; event?: string } };
type Section = { question: number; heading: string; bullets: string[] };
type Plan = { title: string; sections: Section[] };

const CANCELLED = "cancelled"; // the one cause of the source's `abandoned` end: the requester cancelled
const MAX_QUESTIONS = 8;

const parse = (v: unknown) => (typeof v === "string" && "[{".includes(v.trim().charAt(0)) ? JSON.parse(v) : v);
const lines = (s: unknown) =>
  String(s ?? "")
    .split("\n")
    .map((l) => l.replace(/^\s*(\d+[.)]|[-*])\s*/, "").trim())
    .filter(Boolean);

// Asked until given: a subject, an audience and one to eight questions; a decline is the requester's cancel.
export const Brief = observe({ watch: ["form:brief"] }, (d) => {
  const r = d.get("form:brief") as Request | undefined;
  if (r?.status === "declined") return { event: "abandoned", assign: { status: CANCELLED } };
  if (r?.status !== "answered") return undefined;
  const v = r.answer?.value ?? {};
  const subject = String(v.subject ?? "").trim();
  const audience = String(v.audience ?? "").trim();
  const questions = lines(v.questions);
  const problems: string[] = [];
  if (!subject) problems.push("Give the subject.");
  if (!audience) problems.push("Give the audience.");
  if (!questions.length) problems.push("Give at least one question, one per line.");
  if (questions.length > MAX_QUESTIONS) problems.push(`Give at most eight questions (you gave ${questions.length}).`);
  if (problems.length) return { event: "unusable", assign: { note: problems.join(" ") } };
  return { event: "briefed", assign: { brief: { subject, audience, questions }, note: "" } };
});

// The outline's form: a title, one section per question in order, each with a heading and 2–3 bullets.
function outlineProblems(o: any, count: number): string[] {
  const problems: string[] = [];
  if (!o || typeof o !== "object") return ["outline is not an object with title and sections"];
  if (!String(o.title ?? "").trim()) problems.push("the outline has no title");
  const sections = Array.isArray(o.sections) ? o.sections : [];
  if (sections.length !== count) problems.push(`the outline has ${sections.length} sections for ${count} questions: give exactly one section per question`);
  sections.forEach((s: any, i: number) => {
    if (Number(s?.question) !== i + 1) problems.push(`section ${i + 1} must carry question ${i + 1}`);
    if (!String(s?.heading ?? "").trim()) problems.push(`section ${i + 1} has no heading`);
    const b = Array.isArray(s?.bullets) ? s.bullets.filter((x: unknown) => String(x ?? "").trim()) : [];
    if (b.length < 2 || b.length > 3) problems.push(`section ${i + 1} has ${b.length} bullet points, not two or three`);
  });
  return problems;
}

export const DraftOutline = observe({ watch: ["var:outline", "var:brief", "var:outlineTries"] }, (d) => {
  const brief = d.get("var:brief") as { questions: string[] } | undefined;
  let o: any;
  try {
    o = parse(d.get("var:outline"));
  } catch {
    o = undefined;
  }
  const problems = outlineProblems(o, brief?.questions?.length ?? 0);
  if (!problems.length) {
    const plan: Plan = {
      title: String(o.title).trim(),
      sections: o.sections.map((s: any, i: number) => ({
        question: i + 1,
        heading: String(s.heading).trim(),
        bullets: s.bullets.map((x: unknown) => String(x).trim()).filter(Boolean),
      })),
    };
    return { event: "proposed", assign: { outlinePlan: plan, outlineTries: 0 } };
  }
  const tries = Number(d.get("var:outlineTries") ?? 0) + 1;
  const reason = `Check: ${problems.join("; ")}.`;
  return tries >= 3 ? { event: "checkFailed", facts: { reason } } : { event: "revise", facts: { reason }, assign: { outlineTries: tries } };
});

// A choice with text: approve, or send back with comments (the comments feed the next outline); a decline cancels.
export const ApproveOutline = observe({ watch: ["form:outline"] }, (d) => {
  const r = d.get("form:outline") as Request | undefined;
  if (r?.status === "declined") return { event: "abandoned", assign: { status: CANCELLED } };
  const v = r?.answer?.value;
  if (!v) return undefined;
  if (v.decision === "sendBack") {
    const comments = String(v.comments ?? "").trim();
    return { event: "sendBack", facts: { reason: comments || "Say what to change." }, assign: { outlineDecision: v.decision, outlineComments: comments } };
  }
  return { event: "outlineApproved", assign: { outlineDecision: v.decision, outlineComments: "" } };
});

// The join: this round's keys all done (a failed child arrives as childFailed first).
export const Sections = observe({ watch: ["job:*", "var:pending"] }, (d) => {
  const keys = d.get("var:pending") as string[] | undefined;
  const ended = (j?: Job) => j?.status === "done" && j.outcome?.status !== "failed";
  return keys?.every((k) => ended(d.get(`job:${k}`) as Job | undefined)) ? "written" : undefined;
});

export const Join = observe({ watch: ["file:/body.md"] }, (d) => (d.get("file:/body.md") ? "joined" : undefined));

// Introduction and conclusion: each at least one paragraph, no heading of level 1 or 2 (they sit under ## headings).
export const Frame = observe({ watch: ["file:/introduction.md", "file:/conclusion.md", "var:frameTries"] }, (d) => {
  const problems: string[] = [];
  for (const f of ["introduction.md", "conclusion.md"]) {
    const t = String(d.get(`file:/${f}`) ?? "");
    if (!t.trim()) problems.push(`${f} is empty`);
    else if (/^#{1,2}\s/m.test(t)) problems.push(`${f} has a # or ## heading (the report adds its own)`);
  }
  if (!problems.length) return { event: "framed", assign: { frameTries: 0 } };
  const tries = Number(d.get("var:frameTries") ?? 0) + 1;
  const reason = `Check: ${problems.join("; ")}.`;
  return tries >= 3 ? { event: "checkFailed", facts: { reason } } : { event: "revise", facts: { reason }, assign: { frameTries: tries } };
});

export const Compose = observe({ watch: ["file:/report.md"] }, (d) => (d.get("file:/report.md") ? "composed" : undefined));

// Approve, or changes to named sections (by number or heading); a request naming none is re-asked with a note.
export const Final = observe({ watch: ["form:final", "var:outlinePlan"] }, (d) => {
  const r = d.get("form:final") as Request | undefined;
  if (r?.status === "declined") return { event: "abandoned", assign: { status: CANCELLED } };
  const v = r?.answer?.value;
  if (!v) return undefined;
  if (v.decision !== "changes") return { event: "approved", assign: { finalDecision: v.decision, finalNote: "" } };
  const plan = d.get("var:outlinePlan") as Plan;
  const names = String(v.sections ?? "").split(/[,\n]/).map((s) => s.trim()).filter(Boolean);
  const redo: number[] = [];
  const unknown: string[] = [];
  for (const n of names) {
    const byNumber = /^\d+$/.test(n) ? Number(n) : NaN;
    const hit = plan.sections.find((s) => s.question === byNumber || s.heading.toLowerCase() === n.toLowerCase());
    if (hit) {
      if (!redo.includes(hit.question)) redo.push(hit.question);
    } else unknown.push(n);
  }
  const comments = String(v.comments ?? "").trim();
  const list = plan.sections.map((s) => `${s.question}. ${s.heading}`).join("; ");
  if (!redo.length || unknown.length || !comments) {
    const why = !redo.length || unknown.length ? `Name sections of the outline by number or heading (${list})${unknown.length ? `; not found: ${unknown.join(", ")}` : ""}.` : "Say what to change.";
    return { event: "unusable", assign: { finalNote: why } };
  }
  redo.sort((a, b) => a - b);
  return { event: "changes", assign: { finalDecision: v.decision, redo, changeRequest: comments, finalNote: "" } };
});
