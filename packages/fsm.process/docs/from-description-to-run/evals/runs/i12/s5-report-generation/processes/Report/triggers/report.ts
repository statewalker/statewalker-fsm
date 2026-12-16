// Report's triggers. Forms map their decision to an event; an unusable answer asks again with a note.
// DraftOutline checks the agent's outline (bounded: the third failed check ends on checkFailed).
// Sections joins this round's Section children by spawn key.
import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };
type Job = { status: string; outcome?: { status?: string; event?: string } };
type Plan = { title: string; sections: { question: string; heading: string; bullets: string[] }[] };

const MAX_QUESTIONS = 8;
const MAX_CHECKS = 3;

const lines = (s: unknown) =>
  String(s ?? "")
    .split("\n")
    .map((l) => l.replace(/^\s*(\d+[.)]|[-*])\s*/, "").trim())
    .filter(Boolean);

export const Brief = observe({ watch: ["form:brief"] }, (d) => {
  const r = d.get("form:brief") as Request | undefined;
  if (r?.status === "declined") return { event: "cancel", assign: { status: "cancelledAtBrief" } };
  if (r?.status !== "answered") return undefined;
  const v = r.answer?.value ?? {};
  const questions = lines(v.questions);
  if (questions.length === 0 || questions.length > MAX_QUESTIONS) {
    const briefNote = `Give one to eight questions, one per line (you gave ${questions.length}).`;
    return { event: "unusable", assign: { briefNote } };
  }
  const brief = { subject: String(v.subject).trim(), audience: String(v.audience).trim(), questions };
  return { event: "submitted", assign: { brief, briefNote: "", outlineTries: 0 } };
});

function parse(v: unknown): unknown {
  return typeof v === "string" && /^[\[{]/.test(v.trim()) ? JSON.parse(v) : v;
}

/** Problems of an outline against the brief's questions: an empty list when it is well-formed. */
function problemsOf(raw: unknown, questions: string[]) {
  const problems: string[] = [];
  let o: any;
  try {
    o = parse(raw);
  } catch {
    return { problems: ["outline is not valid JSON"] };
  }
  if (!o || typeof o !== "object") return { problems: ["outline is not an object with title and sections"] };
  if (typeof o.title !== "string" || !o.title.trim()) problems.push("the outline has no title");
  const sections = Array.isArray(o.sections) ? o.sections : [];
  if (sections.length !== questions.length)
    problems.push(`the outline has ${sections.length} sections for ${questions.length} questions: one section per question`);
  sections.forEach((s: any, i: number) => {
    if (typeof s?.heading !== "string" || !s.heading.trim()) problems.push(`section ${i + 1} has no heading`);
    const bullets = Array.isArray(s?.bullets) ? s.bullets.filter((b: unknown) => typeof b === "string" && b.trim()) : [];
    if (bullets.length < 2 || bullets.length > 3)
      problems.push(`section ${i + 1} has ${bullets.length} bullet points: give two or three`);
  });
  if (problems.length) return { problems };
  const plan: Plan = {
    title: o.title.trim(),
    sections: sections.map((s: any, i: number) => ({
      question: questions[i],
      heading: s.heading.trim(),
      bullets: s.bullets.map((b: string) => b.trim()).filter(Boolean),
    })),
  };
  return { problems, plan };
}

export const DraftOutline = observe({ watch: ["var:outline", "var:brief", "var:outlineTries"] }, (d) => {
  const raw = d.get("var:outline");
  if (raw === undefined) return undefined;
  const brief = d.get("var:brief") as { questions: string[] };
  const tries = (d.get("var:outlineTries") as number | undefined) ?? 0;
  const { problems, plan } = problemsOf(raw, brief.questions);
  if (plan) return { event: "drafted", assign: { plan, outlineTries: 0 } };
  if (tries + 1 >= MAX_CHECKS) return { event: "checkFailed", assign: { outlineTries: tries + 1 } };
  return { event: "recheck", facts: { reason: problems.join("; ") }, assign: { outlineTries: tries + 1 } };
});

export const ApproveOutline = observe({ watch: ["form:outlineReview"] }, (d) => {
  const r = d.get("form:outlineReview") as Request | undefined;
  if (r?.status === "declined") return { event: "cancel", assign: { status: "cancelledAtOutline", outlineNote: "" } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "approve") return { event: "approve", assign: { outlineReview: v, outlineNote: "", feedback: "" } };
  const comments = String(v.comments ?? "").trim();
  if (!comments) return { event: "unclear", assign: { outlineNote: "Say what to change in the outline when you send it back." } };
  return {
    event: "sendBack",
    facts: { reason: comments },
    assign: { outlineReview: v, feedback: comments, outlineNote: "", outlineTries: 0 },
  };
});

export const Sections = observe({ watch: ["job:*", "var:pending"] }, (d) => {
  const keys = (d.get("var:pending") as string[] | undefined) ?? [];
  const jobs = keys.map((k) => d.get(`job:${k}`) as Job | undefined);
  return keys.length && jobs.every((j) => j?.status === "done") ? "written" : undefined;
});

export const Collect = observe({ watch: ["file:/body.md"] }, (d) => (d.get("file:/body.md") ? "collected" : undefined));

export const WriteFrame = observe({ watch: ["file:/intro.md", "file:/conclusion.md"] }, (d) => {
  const intro = String(d.get("file:/intro.md") ?? "").trim();
  const conclusion = String(d.get("file:/conclusion.md") ?? "").trim();
  return intro && conclusion ? "framed" : undefined;
});

export const Assemble = observe({ watch: ["var:assembled"] }, (d) => (d.get("var:assembled") ? "assembled" : undefined));

/** The section numbers named (by number or heading), or the names not in the outline. */
function named(text: string, plan: Plan) {
  const items = text.split(",").map((s) => s.trim()).filter(Boolean);
  const found: number[] = [];
  const unknown: string[] = [];
  for (const item of items) {
    const n = /^\d+$/.test(item) ? Number(item) : plan.sections.findIndex((s) => s.heading.toLowerCase() === item.toLowerCase()) + 1;
    if (n >= 1 && n <= plan.sections.length) {
      if (!found.includes(n)) found.push(n);
    } else unknown.push(item);
  }
  return { found: found.sort((a, b) => a - b), unknown };
}

export const FinalApproval = observe({ watch: ["form:final", "var:plan"] }, (d) => {
  const r = d.get("form:final") as Request | undefined;
  if (r?.status === "declined") return { event: "cancel", assign: { status: "cancelledAtFinal", finalNote: "" } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "approve") return { event: "approved", assign: { finalReview: v, status: "approved", finalNote: "" } };
  const plan = d.get("var:plan") as Plan;
  const { found, unknown } = named(String(v.sections ?? ""), plan);
  const changes = String(v.changes ?? "").trim();
  const headings = plan.sections.map((s, i) => `${i + 1}. ${s.heading}`).join("; ");
  if (unknown.length || !found.length) {
    const finalNote = unknown.length
      ? `Not sections of the outline: ${unknown.join(", ")}. Name sections by number or heading: ${headings}.`
      : `Name the sections to change, by number or heading: ${headings}.`;
    return { event: "unusable", assign: { finalNote } };
  }
  if (!changes) return { event: "unusable", assign: { finalNote: "Say what to change in the named sections." } };
  return {
    event: "revise",
    facts: { reason: changes },
    assign: { finalReview: v, redo: found, requested: changes, finalNote: "" },
  };
});

export const Abandoned = observe({ watch: ["state:visit"] }, () => "abandoned");
