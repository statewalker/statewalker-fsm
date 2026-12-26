// Report's triggers: one per leaf, named as the state.
import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { value?: any; reason?: string } };
type Job = { status: string; outcome?: { status: string; event?: string } };
type Plan = { title: string; sections: { question: number; heading: string; bullets: string[] }[] };

const parse = (v: unknown) => (typeof v === "string" && "[{".includes(v.trim().charAt(0)) ? JSON.parse(v) : v);
const WITHDRAWN = "withdrawn";

// Asked until 1 to 8 questions are given; a decline abandons the report.
export const Brief = observe({ watch: ["form:brief"] }, (d) => {
  const r = d.get("form:brief") as Request | undefined;
  if (r?.status === "declined") return { event: "abandoned", assign: { status: WITHDRAWN } };
  if (r?.status !== "answered") return undefined;
  const v = r.answer?.value ?? {};
  const questions = String(v.questions ?? "").split("\n").map((s) => s.trim()).filter(Boolean);
  const subject = String(v.subject ?? "").trim();
  const audience = String(v.audience ?? "").trim();
  if (!subject || !audience) return { event: "unusable", assign: { note: "Give the subject and the audience." } };
  if (questions.length < 1 || questions.length > 8)
    return { event: "unusable", assign: { note: `Give one to eight questions, one per line (you gave ${questions.length}).` } };
  return { event: "briefed", assign: { brief: { subject, audience }, questions, note: "" } };
});

// The assistant's outline: a title, one section per question in order, each a heading and 2-3 bullets.
export const Outline = observe({ watch: ["var:outline", "var:questions", "var:outlineTries"] }, (d) => {
  const questions = (d.get("var:questions") as string[] | undefined) ?? [];
  let plan: any;
  try { plan = parse(d.get("var:outline")); } catch { plan = undefined; }
  const problems: string[] = [];
  if (!plan || typeof plan !== "object") problems.push("outline is not an object { title, sections }");
  else {
    if (!String(plan.title ?? "").trim()) problems.push("outline has no title");
    const sections = Array.isArray(plan.sections) ? plan.sections : [];
    if (sections.length !== questions.length)
      problems.push(`outline has ${sections.length} sections for ${questions.length} questions: one section per question`);
    sections.forEach((s: any, i: number) => {
      if (Number(s?.question) !== i + 1) problems.push(`section ${i + 1} must answer question ${i + 1}`);
      if (!String(s?.heading ?? "").trim()) problems.push(`section ${i + 1} has no heading`);
      const n = Array.isArray(s?.bullets) ? s.bullets.filter((b: unknown) => String(b ?? "").trim()).length : 0;
      if (n < 2 || n > 3) problems.push(`section ${i + 1} has ${n} bullets, not two or three`);
    });
  }
  if (!problems.length) {
    const outlinePlan: Plan = {
      title: String(plan.title).trim(),
      sections: plan.sections.map((s: any, i: number) => ({
        question: i + 1,
        heading: String(s.heading).replace(/^#+\s*/, "").trim(),
        bullets: s.bullets.map((b: unknown) => String(b).trim()).filter(Boolean),
      })),
    };
    return { event: "outlined", assign: { outlinePlan, outlineTries: 0 } };
  }
  const tries = Number(d.get("var:outlineTries") ?? 0) + 1;
  const reason = `Check: ${problems.join("; ")}.`;
  return tries >= 3 ? { event: "checkFailed", facts: { reason } } : { event: "revise", facts: { reason }, assign: { outlineTries: tries } };
});

export const OutlineReview = observe({ watch: ["form:outline", "var:outlinePlan"] }, (d) => {
  const r = d.get("form:outline") as Request | undefined;
  if (r?.status === "declined") return { event: "abandoned", assign: { status: WITHDRAWN } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "sendBack") {
    const comments = String(v.comments ?? "").trim() || "Revise the outline.";
    return { event: "sendBack", facts: { reason: comments }, assign: { outlineDecision: v.decision, outlineComments: comments } };
  }
  const plan = d.get("var:outlinePlan") as Plan;
  return {
    event: "outlineApproved",
    assign: { outlineDecision: v.decision, outlineComments: "", redo: plan.sections.map((s) => s.question) },
  };
});

// The join: every key spawned this round is done and did not fail.
export const Sections = observe({ watch: ["job:*", "var:pending"] }, (d) => {
  const keys = (d.get("var:pending") as string[] | undefined) ?? [];
  const ended = (j?: Job) => j?.status === "done" && j.outcome?.status !== "failed";
  return keys.length && keys.every((k) => ended(d.get(`job:${k}`) as Job | undefined)) ? "written" : undefined;
});

export const Collect = observe({ watch: ["file:/body.md", "var:reviewNotes"] }, (d) =>
  d.get("file:/body.md") && Array.isArray(d.get("var:reviewNotes")) ? "collected" : undefined,
);

// Introduction and conclusion: present, without headings (they go under the report's own headings).
export const Frame = observe({ watch: ["file:/introduction.md", "file:/conclusion.md", "var:frameTries"] }, (d) => {
  const problems: string[] = [];
  for (const name of ["introduction.md", "conclusion.md"]) {
    const text = String(d.get(`file:/${name}`) ?? "");
    if (!text.trim()) problems.push(`${name} is empty`);
    else if (/^\s*#/m.test(text)) problems.push(`${name} has a heading`);
  }
  if (!problems.length) return { event: "framed", assign: { frameTries: 0 } };
  const tries = Number(d.get("var:frameTries") ?? 0) + 1;
  const reason = `Check: ${problems.join("; ")}.`;
  return tries >= 3 ? { event: "checkFailed", facts: { reason } } : { event: "reframe", facts: { reason }, assign: { frameTries: tries } };
});

export const Assemble = observe({ watch: ["file:/report.md"] }, (d) => (d.get("file:/report.md") ? "assembled" : undefined));

// Approve, or changes to named sections (numbers or headings); names not in the outline are re-asked.
export const FinalReview = observe({ watch: ["form:final", "var:outlinePlan"] }, (d) => {
  const r = d.get("form:final") as Request | undefined;
  if (r?.status === "declined") return { event: "abandoned", assign: { status: WITHDRAWN } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "approve") return { event: "approved", assign: { finalDecision: v.decision, finalNote: "" } };
  const plan = d.get("var:outlinePlan") as Plan;
  const names = String(v.sections ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const picked: number[] = [];
  const unknown: string[] = [];
  for (const n of names) {
    const byNumber = /^\d+$/.test(n) ? plan.sections.find((s) => s.question === Number(n)) : undefined;
    const hit = byNumber ?? plan.sections.find((s) => norm(s.heading) === norm(n));
    if (hit) { if (!picked.includes(hit.question)) picked.push(hit.question); } else unknown.push(n);
  }
  if (!picked.length || unknown.length) {
    const finalNote = unknown.length
      ? `Not a section of the outline: ${unknown.join(", ")}. Name sections by number or heading.`
      : "Name the sections to change, by number or heading.";
    return { event: "unclear", assign: { finalNote } };
  }
  const comments = String(v.comments ?? "").trim() || "Improve this section.";
  return {
    event: "changes",
    facts: { reason: comments },
    assign: { finalDecision: v.decision, redo: picked.sort((a, b) => a - b), changeRequest: comments, finalNote: "" },
  };
});
