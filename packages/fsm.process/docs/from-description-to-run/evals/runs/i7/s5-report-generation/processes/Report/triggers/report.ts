// Triggers of the Report process. Values assigned or compared are kept in constants (P2 reads
// every string literal returned as an event). Helpers come first: they are not checked as states.
import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };
type Job = { status: string; outcome?: { status: string; event?: string } };
type Outline = { title?: unknown; sections?: { heading?: unknown; bullets?: unknown }[] };

const NONE = "";
const WITHDRAWN = "withdrawn";
const CANCELLED_AT_OUTLINE = "cancelledAtOutline";
const CANCELLED_AT_FINAL = "cancelledAtFinal";
const APPROVED = "approved";
const APPROVE = "approve";
const SEND_BACK = "sendBack";
const CHANGES = "changes";
const MAX_TRIES = 3;
const MAX_QUESTIONS = 8;
const NEWLINE = "\n";
const COMMA = ",";
const HEADING_LINE = /^\s{0,3}#/m;

function lines(text: unknown): string[] {
  return String(text ?? NONE).split(NEWLINE).map((s) => s.trim()).filter(Boolean);
}
function outlineProblem(outline: Outline | undefined, questions: number): string | undefined {
  if (!outline || typeof outline !== "object") return "outline is missing: return an object { title, sections }";
  if (typeof outline.title !== "string" || !outline.title.trim()) return "outline.title is missing";
  const sections = Array.isArray(outline.sections) ? outline.sections : [];
  if (sections.length !== questions)
    return `outline has ${sections.length} sections but the brief has ${questions} questions: give exactly one section per question, in order`;
  for (const [i, s] of sections.entries()) {
    if (typeof s?.heading !== "string" || !s.heading.trim()) return `section ${i + 1} has no heading`;
    const bullets = Array.isArray(s.bullets) ? s.bullets.filter((b) => typeof b === "string" && b.trim()) : [];
    if (bullets.length < 2 || bullets.length > 3) return `section ${i + 1} has ${bullets.length} bullet points: give two or three`;
  }
  return undefined;
}
function pickSections(spec: unknown, outline: Outline | undefined): number[] | undefined {
  const sections = outline?.sections ?? [];
  const picked: number[] = [];
  for (const token of String(spec ?? NONE).split(COMMA).map((s) => s.trim()).filter(Boolean)) {
    const n = Number(token);
    const i = Number.isInteger(n) ? n : sections.findIndex((s) => String(s.heading).toLowerCase() === token.toLowerCase()) + 1;
    if (i < 1 || i > sections.length) return undefined;
    if (!picked.includes(i)) picked.push(i);
  }
  return picked.length ? picked.sort((a, b) => a - b) : undefined;
}
function frameProblem(intro: unknown, conclusion: unknown): string | undefined {
  if (!String(intro ?? NONE).trim()) return "intro.md is missing or empty";
  if (!String(conclusion ?? NONE).trim()) return "conclusion.md is missing or empty";
  if (HEADING_LINE.test(String(intro))) return "intro.md has a heading line; the report adds the heading itself";
  if (HEADING_LINE.test(String(conclusion))) return "conclusion.md has a heading line; the report adds the heading itself";
  return undefined;
}
const BRIEF_NOTE = "Give one to eight questions, one per line.";
const SEND_BACK_NOTE = "To send the outline back, say what to change in Comments.";
const CHANGES_NOTE = "To ask for changes, name sections of the outline (numbers or headings, comma-separated) and say what to change in Comments.";

export const Brief = observe({ watch: ["form:brief"] }, (d) => {
  const r = d.get("form:brief") as Request | undefined;
  if (r?.status === "declined") return { event: "abandoned", assign: { status: WITHDRAWN } };
  if (r?.status !== "answered") return undefined;
  const v = r.answer?.value ?? {};
  const questions = lines(v.questions);
  if (questions.length < 1 || questions.length > MAX_QUESTIONS)
    return { event: "unusable", facts: { reason: BRIEF_NOTE }, assign: { briefNote: BRIEF_NOTE } };
  return {
    event: "briefed",
    assign: { brief: { subject: v.subject, audience: v.audience, questions }, briefNote: NONE, outlineAttempt: 1, outlineTries: 0 },
  };
});

export const Outline = observe(
  { watch: ["var:outline", "var:outlinedAttempt", "var:outlineAttempt", "var:outlineTries", "var:brief"] },
  (d) => {
    const attempt = d.get("var:outlineAttempt") as number;
    const stamp = d.get("var:outlinedAttempt");
    const questions = ((d.get("var:brief") as { questions?: string[] } | undefined)?.questions ?? []).length;
    const problem =
      stamp !== attempt ? `outlinedAttempt must be ${attempt}` : outlineProblem(d.get("var:outline") as Outline, questions);
    if (!problem) return "outlined";
    const tries = ((d.get("var:outlineTries") as number | undefined) ?? 0) + 1;
    if (tries >= MAX_TRIES) return { event: "failed", facts: { reason: problem } };
    return { event: "retry", facts: { reason: problem }, assign: { outlineTries: tries, outlineAttempt: attempt + 1 } };
  },
);

export const ReviewOutline = observe({ watch: ["form:outlineReview", "var:outline", "var:outlineAttempt"] }, (d) => {
  const r = d.get("form:outlineReview") as Request | undefined;
  if (r?.status === "declined") return { event: "abandoned", assign: { status: CANCELLED_AT_OUTLINE } };
  if (r?.status !== "answered") return undefined;
  const v = r.answer?.value ?? {};
  const comments = String(v.comments ?? NONE).trim();
  if (v.decision === APPROVE) {
    const n = ((d.get("var:outline") as Outline | undefined)?.sections ?? []).length;
    const redo = Array.from({ length: n }, (_, i) => i + 1);
    return { event: "approve", assign: { outlineReview: v, redo, requestComments: NONE, reviewNote: NONE } };
  }
  if (v.decision === SEND_BACK && comments) {
    const attempt = (d.get("var:outlineAttempt") as number) + 1;
    return {
      event: "sendBack",
      facts: { reason: comments },
      assign: { outlineReview: v, outlineAttempt: attempt, outlineTries: 0, reviewNote: NONE },
    };
  }
  return { event: "unusable", assign: { outlineReview: v, reviewNote: SEND_BACK_NOTE } };
});

export const Write = observe({ watch: ["job:*", "var:pending"] }, (d) => {
  const keys = (d.get("var:pending") as string[] | undefined) ?? [];
  const jobs = keys.map((k) => d.get(`job:${k}`) as Job | undefined);
  return keys.length && jobs.every((j) => j?.status === "done") ? "written" : undefined;
});

export const Collect = observe({ watch: ["state:visit", "var:collectedVisit", "var:frameAttempt"] }, (d) => {
  if (d.get("var:collectedVisit") === undefined) return undefined;
  const attempt = ((d.get("var:frameAttempt") as number | undefined) ?? 0) + 1;
  return { event: "collected", assign: { frameAttempt: attempt, frameTries: 0 } };
});

export const Frame = observe(
  { watch: ["file:/intro.md", "file:/conclusion.md", "var:framedAttempt", "var:frameAttempt", "var:frameTries"] },
  (d) => {
    const attempt = d.get("var:frameAttempt") as number;
    const problem =
      d.get("var:framedAttempt") !== attempt
        ? `framedAttempt must be ${attempt}`
        : frameProblem(d.get("file:/intro.md"), d.get("file:/conclusion.md"));
    if (!problem) return "framed";
    const tries = ((d.get("var:frameTries") as number | undefined) ?? 0) + 1;
    if (tries >= MAX_TRIES) return { event: "failed", facts: { reason: problem } };
    return { event: "retry", facts: { reason: problem }, assign: { frameTries: tries, frameAttempt: attempt + 1 } };
  },
);

export const Assemble = observe({ watch: ["state:visit", "var:assembledVisit"] }, (d) =>
  d.get("var:assembledVisit") === undefined ? undefined : "assembled",
);

export const FinalReview = observe({ watch: ["form:final", "var:outline"] }, (d) => {
  const r = d.get("form:final") as Request | undefined;
  if (r?.status === "declined") return { event: "abandoned", assign: { status: CANCELLED_AT_FINAL } };
  if (r?.status !== "answered") return undefined;
  const v = r.answer?.value ?? {};
  if (v.decision === APPROVE) return { event: "approved", assign: { final: v, status: APPROVED, finalNote: NONE } };
  const redo = v.decision === CHANGES ? pickSections(v.sections, d.get("var:outline") as Outline) : undefined;
  const comments = String(v.comments ?? NONE).trim();
  if (!redo || !comments) return { event: "unusable", assign: { final: v, finalNote: CHANGES_NOTE } };
  return { event: "changes", assign: { final: v, redo, requestComments: comments, finalNote: NONE } };
});
