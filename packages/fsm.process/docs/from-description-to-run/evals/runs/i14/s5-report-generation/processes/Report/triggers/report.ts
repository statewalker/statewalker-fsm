// Report's triggers: the requester's forms, the outline's shape check, the join over the sections.
import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };
type Job = { status: string; outcome?: { status: string; event?: string } };
type Plan = { title: string; sections: { heading: string; bullets: string[] }[] };

const lines = (s: string) => s.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
const clean = (s: string) => s.replace(/[*_`]/g, "").trim();

/** Parses outline.md: '# title', then '## heading' with '- bullet' lines. */
function parseOutline(text: string): Plan {
  const plan: Plan = { title: "", sections: [] };
  for (const raw of text.split(/\r?\n/)) {
    const l = raw.trim();
    if (/^#\s+/.test(l) && !plan.title && plan.sections.length === 0) plan.title = clean(l.replace(/^#\s+/, ""));
    else if (/^##\s+/.test(l)) plan.sections.push({ heading: clean(l.replace(/^##\s+/, "")), bullets: [] });
    else if (/^[-*]\s+/.test(l) && plan.sections.length) plan.sections[plan.sections.length - 1].bullets.push(clean(l.replace(/^[-*]\s+/, "")));
  }
  return plan;
}

/** The outline's problems, as a list (empty when it has the shape the source asks for). */
function outlineProblems(plan: Plan, questions: number): string[] {
  const p: string[] = [];
  if (!plan.title) p.push("outline.md has no '# ' title line");
  if (plan.sections.length !== questions)
    p.push(`outline.md has ${plan.sections.length} '## ' sections, the brief has ${questions} questions (one section per question)`);
  plan.sections.forEach((s, i) => {
    if (s.bullets.length < 2 || s.bullets.length > 3)
      p.push(`section ${i + 1} ("${s.heading}") has ${s.bullets.length} bullet points, not two or three`);
  });
  return p;
}

export const Brief = observe({ watch: ["form:brief"] }, (d) => {
  const r = d.get("form:brief") as Request | undefined;
  if (r?.status === "declined") return { event: "abandoned", assign: { status: "cancelled at brief" } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  const questions = lines(String(v.questions ?? ""));
  if (questions.length < 1 || questions.length > 8)
    return { event: "unusable", assign: { briefNote: `Give one to eight questions, one per line (you gave ${questions.length}).` } };
  return {
    event: "briefed",
    assign: { brief: { subject: String(v.subject).trim(), audience: String(v.audience).trim(), questions }, briefNote: "", tries: 0, outlineFeedback: "" },
  };
});

export const Outline = observe({ watch: ["file:/outline.md", "var:brief", "var:tries"] }, (d) => {
  const text = d.get("file:/outline.md") as string | undefined;
  const brief = d.get("var:brief") as { questions: string[] } | undefined;
  if (!text || !brief) return undefined;
  const plan = parseOutline(text);
  const problems = outlineProblems(plan, brief.questions.length);
  if (problems.length === 0) return { event: "outlined", assign: { plan, tries: 0 } };
  const tries = ((d.get("var:tries") as number | undefined) ?? 0) + 1;
  if (tries >= 3) return { event: "checkFailed", assign: { tries, outlineProblems: problems } };
  return { event: "redo", facts: { reason: `Check: ${problems.join("; ")}.` }, assign: { tries } };
});

export const ApproveOutline = observe({ watch: ["form:outlineReview"] }, (d) => {
  const r = d.get("form:outlineReview") as Request | undefined;
  if (r?.status === "declined") return { event: "abandoned", assign: { status: "cancelled at outline", outlineReview: { declined: r.answer?.reason ?? "" } } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  const comments = String(v.comments ?? "").trim();
  if (v.decision === "sendBack" && !comments)
    return { event: "unclear", assign: { outlineReview: v, outlineNote: "Say what to change in the outline." } };
  if (v.decision === "sendBack")
    return { event: "sendBack", facts: { reason: comments }, assign: { outlineReview: v, outlineFeedback: comments, outlineNote: "", tries: 0 } };
  return { event: "approve", assign: { outlineReview: v, outlineFeedback: "", outlineNote: "" } };
});

export const Sections = observe({ watch: ["job:*", "var:pending"] }, (d) => {
  const keys = (d.get("var:pending") as string[] | undefined) ?? [];
  const jobs = keys.map((k) => d.get(`job:${k}`) as Job | undefined);
  return keys.length && jobs.every((j) => j?.status === "done") ? "written" : undefined;
});

export const Collect = observe({ watch: ["file:/body.md", "var:reviewNotes"] }, (d) =>
  d.get("file:/body.md") && Array.isArray(d.get("var:reviewNotes")) ? "collected" : undefined,
);

export const Frame = observe({ watch: ["file:/intro.md", "file:/conclusion.md"] }, (d) => {
  const intro = (d.get("file:/intro.md") as string | undefined)?.trim();
  const conclusion = (d.get("file:/conclusion.md") as string | undefined)?.trim();
  return intro && conclusion ? "framed" : undefined;
});

export const Assemble = observe({ watch: ["file:/report.md"] }, (d) => (d.get("file:/report.md") ? "assembled" : undefined));

export const FinalApproval = observe({ watch: ["form:final", "var:plan"] }, (d) => {
  const r = d.get("form:final") as Request | undefined;
  if (r?.status === "declined") return { event: "abandoned", assign: { status: "cancelled at final approval", finalReview: { declined: r.answer?.reason ?? "" } } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "approve") return { event: "approved", assign: { finalReview: v, status: "approved", finalNote: "" } };
  const plan = d.get("var:plan") as Plan;
  const names = String(v.sections ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  const comments = String(v.comments ?? "").trim();
  const slots: number[] = [];
  const unknown: string[] = [];
  for (const n of names) {
    const byNumber = /^\d+$/.test(n) ? Number(n) : 0;
    const byHeading = plan.sections.findIndex((s) => s.heading.toLowerCase() === n.toLowerCase()) + 1;
    const slot = byNumber >= 1 && byNumber <= plan.sections.length ? byNumber : byHeading;
    if (slot) { if (!slots.includes(slot)) slots.push(slot); } else unknown.push(n);
  }
  if (!names.length || unknown.length || !comments) {
    const why = !names.length ? "Name the sections to change." : unknown.length ? `Not sections of the outline: ${unknown.join(", ")}. Use numbers 1-${plan.sections.length} or headings.` : "Say what to change.";
    return { event: "unusable", assign: { finalReview: v, finalNote: why } };
  }
  slots.sort((a, b) => a - b);
  return { event: "changes", facts: { reason: comments }, assign: { finalReview: v, redo: slots, changeNotes: comments, finalNote: "" } };
});
