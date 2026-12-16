// Report's triggers: the requester's three forms, the outline agent's stamp, the join over this
// round's Section children, the assembly's code states and the assistant's introduction and conclusion.
import { observe } from "@statewalker/fsm-process.core/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };
type Job = { status: string; outcome?: { status: string; event?: string } };
type Section = { heading: string; bullets: string[] };
type Outline = { title?: string; sections?: Section[] };

const MAX_QUESTIONS = 8;
const PUBLISHED = "published";

export const Brief = observe({ watch: ["form:brief"] }, (d) => {
  const r = d.get("form:brief") as Request | undefined;
  if (r?.status === "declined") return "abandoned";
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  const questions = String(v.questions ?? "")
    .split("\n")
    .map((q: string) => q.replace(/^\s*(?:[-*]|\d+[.)])\s*/, "").trim())
    .filter(Boolean);
  const brief = { subject: v.subject, audience: v.audience, questions };
  if (questions.length < 1 || questions.length > MAX_QUESTIONS) {
    const reason = `The brief lists ${questions.length} questions: give one to ${MAX_QUESTIONS}, one per line.`;
    return { event: "unusable", facts: { reason }, assign: { briefAnswer: v } };
  }
  return { event: "briefed", assign: { brief, briefAnswer: v } };
});

export const Outline = observe(
  { watch: ["var:outline", "var:outlineRound", "var:outlineRevisions", "var:brief", "file:/outline.md"] },
  (d) => {
    const round = (d.get("var:outlineRevisions") as number | undefined) ?? 0;
    if (Number(d.get("var:outlineRound")) !== round || !d.get("file:/outline.md")) return undefined;
    let o = d.get("var:outline") as Outline | string | undefined;
    if (typeof o === "string") {
      try { o = JSON.parse(o) as Outline; } catch { o = undefined; }
    }
    const want = ((d.get("var:brief") as { questions?: string[] } | undefined)?.questions ?? []).length;
    const sections = (o as Outline | undefined)?.sections ?? [];
    const ok = Boolean((o as Outline | undefined)?.title) && sections.length === want &&
      sections.every((s) => s.heading && Array.isArray(s.bullets) && s.bullets.length >= 2 && s.bullets.length <= 3);
    return ok ? "outlined" : "failed";
  },
);

export const ApproveOutline = observe({ watch: ["form:outline", "var:outlineRevisions"] }, (d) => {
  const r = d.get("form:outline") as Request | undefined;
  if (r?.status === "declined") return { event: "abandoned", assign: { outlineDecision: { decision: "declined", reason: r.answer?.reason } } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "approve") return { event: "outlineApproved", assign: { outlineDecision: v } };
  if (v.decision === "cancel") return { event: "abandoned", assign: { outlineDecision: v } };
  const n = (d.get("var:outlineRevisions") as number | undefined) ?? 0;
  const reason = v.comments ? String(v.comments) : "The requester sent the outline back without comments.";
  return { event: "revise", facts: { reason }, assign: { outlineDecision: v, outlineRevisions: n + 1 } };
});

export const Sections = observe({ watch: ["job:*", "var:pending"] }, (d) => {
  const keys = (d.get("var:pending") as string[] | undefined) ?? [];
  const jobs = keys.map((k) => d.get(`job:${k}`) as Job | undefined);
  if (!keys.length || !jobs.every((j) => j?.status === "done")) return undefined;
  return jobs.every((j) => j?.outcome?.event === PUBLISHED) ? "written" : "failed";
});

export const Collect = observe({ watch: ["state:visit"] }, () => "collected");

export const Frame = observe(
  { watch: ["var:framedRound", "var:finalRound", "file:/intro.md", "file:/conclusion.md"] },
  (d) => {
    const round = (d.get("var:finalRound") as number | undefined) ?? 0;
    const ready = Number(d.get("var:framedRound")) === round && d.get("file:/intro.md") && d.get("file:/conclusion.md");
    return ready ? "framed" : undefined;
  },
);

export const Join = observe({ watch: ["state:visit"] }, () => "assembled");

export const FinalApproval = observe({ watch: ["form:final", "var:outline", "var:finalRound"] }, (d) => {
  const r = d.get("form:final") as Request | undefined;
  if (r?.status === "declined") return { event: "abandoned", assign: { finalDecision: { decision: "declined", reason: r.answer?.reason } } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "approve") return { event: "approved", assign: { finalDecision: v } };
  if (v.decision === "cancel") return { event: "abandoned", assign: { finalDecision: v } };
  let o = d.get("var:outline") as Outline | string | undefined;
  if (typeof o === "string") {
    try { o = JSON.parse(o) as Outline; } catch { o = undefined; }
  }
  const headings = ((o as Outline | undefined)?.sections ?? []).map((s) => String(s.heading).toLowerCase());
  const names = String(v.sections ?? "").split(",").map((s: string) => s.trim()).filter(Boolean);
  const unknown: string[] = [];
  const slots: number[] = [];
  for (const name of names) {
    const n = Number(name);
    const slot = Number.isInteger(n) && n >= 1 && n <= headings.length
      ? n
      : headings.findIndex((h) => h.includes(name.toLowerCase())) + 1;
    if (slot > 0) { if (!slots.includes(slot)) slots.push(slot); } else unknown.push(name);
  }
  if (!names.length || unknown.length) {
    const listed = headings.map((h, i) => `${i + 1}. ${h}`).join("; ");
    const reason = names.length
      ? `Not in the outline: ${unknown.join(", ")}. Name sections by number or heading: ${listed}.`
      : `Name the sections to change, by number or heading: ${listed}.`;
    return { event: "unusable", facts: { reason }, assign: { finalDecision: v, finalProblem: reason } };
  }
  const n = (d.get("var:finalRound") as number | undefined) ?? 0;
  const comments = v.comments ? String(v.comments) : "The requester asked for changes without comments.";
  slots.sort((a, b) => a - b);
  return { event: "changes", facts: { reason: comments }, assign: { finalDecision: v, redo: slots, changeRequest: comments, finalRound: n + 1, finalProblem: "" } };
});
