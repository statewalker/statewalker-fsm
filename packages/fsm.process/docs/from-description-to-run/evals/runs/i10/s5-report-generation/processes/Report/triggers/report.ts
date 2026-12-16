// Report's triggers: the requester's three forms, the outline check (a bounded loop with no person),
// the join over this round's Section children, and the code states' pass-throughs.
import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };
type Job = { status: string; outcome?: { status: string; event?: string } };
type Plan = { title: string; sections: { heading: string; bullets: string[] }[] };

const MAX_QUESTIONS = 8;
const MAX_OUTLINE_TRIES = 3;
const WITHDRAWN = "withdrawn";
const CANCELLED_AT_OUTLINE = "cancelledAtOutline";
const CANCELLED_AT_FINAL = "cancelledAtFinal";
const OUTLINE_CHECK_FAILED = "outlineCheckFailed";
const DECLINED = "declined";
const APPROVE = "approve";
const SEND_BACK = "sendBack";
const CHANGES = "changes";
const NONE = "";
const NO_QUESTIONS = "Give at least one question, one per line.";
const TOO_MANY = "Give at most eight questions, one per line.";
const SAY_WHAT = "Say what to change in the outline when you send it back.";
const NAME_SECTIONS = "Name the sections to change (their numbers or headings) and say what to change.";

const lines = (s: unknown) =>
  String(s ?? "")
    .split(/\r?\n/)
    .map((l) => l.replace(/^\s*(?:[-*]|\d+[.)])\s*/, "").trim())
    .filter(Boolean);
const norm = (s: unknown) =>
  String(s ?? "")
    .toLowerCase()
    .replace(/[`*_#?.!:]/g, "")
    .replace(/\s+/g, " ")
    .trim();
const parse = (v: unknown) => {
  if (typeof v !== "string") return v;
  try {
    return JSON.parse(v);
  } catch {
    return undefined;
  }
};

// The outline's rules, as the reason sent back to the agent ("" when it holds).
function outlineProblem(raw: unknown, questions: string[]): string {
  const o = parse(raw) as Plan | undefined;
  if (!o || typeof o !== "object") return "The outline variable is not an object { title, sections }.";
  if (!String(o.title ?? "").trim()) return "The outline has no title.";
  const sections = Array.isArray(o.sections) ? o.sections : [];
  if (sections.length !== questions.length)
    return `The outline has ${sections.length} sections; the brief has ${questions.length} questions, one section each.`;
  for (let i = 0; i < sections.length; i++) {
    const s = sections[i] ?? ({} as Plan["sections"][0]);
    if (!String(s.heading ?? "").trim()) return `The outline's section ${i + 1} has no heading.`;
    const b = (Array.isArray(s.bullets) ? s.bullets : lines(s.bullets)).filter((x) => String(x).trim());
    if (b.length < 2 || b.length > 3)
      return `The outline's section ${i + 1} has ${b.length} bullets; each section needs two or three.`;
  }
  return NONE;
}

export const Brief = observe({ watch: ["form:brief"] }, (d) => {
  const r = d.get("form:brief") as Request | undefined;
  if (r?.status === "declined") return { event: "cancelled", assign: { status: WITHDRAWN } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  const questions = lines(v.questions);
  const subject = String(v.subject ?? "").trim();
  const audience = String(v.audience ?? "").trim();
  if (!questions.length || !subject || !audience)
    return { event: "unusable", assign: { briefAnswer: v, briefNote: NO_QUESTIONS } };
  if (questions.length > MAX_QUESTIONS) return { event: "unusable", assign: { briefAnswer: v, briefNote: TOO_MANY } };
  return {
    event: "briefed",
    assign: { brief: { subject, audience, questions }, briefAnswer: v, briefNote: NONE, tries: 0 },
  };
});

// The agent's outline, checked against the brief; a broken rule goes back to the agent, the third
// broken rule in a row ends the report as abandoned (the source's not-success end).
export const Outline = observe(
  { watch: ["var:outline", "file:/outline.md", "var:brief", "var:tries"] },
  (d) => {
    const raw = d.get("var:outline");
    const md = d.get("file:/outline.md") as string | undefined;
    if (raw === undefined || !md) return undefined;
    const questions = ((d.get("var:brief") as { questions?: string[] } | undefined)?.questions ?? []) as string[];
    const problem = outlineProblem(raw, questions);
    const tries = ((d.get("var:tries") as number | undefined) ?? 0) + 1;
    if (problem && tries >= MAX_OUTLINE_TRIES)
      return { event: "checkFailed", assign: { tries, status: OUTLINE_CHECK_FAILED, outlineProblem: problem } };
    if (problem) return { event: "retry", facts: { reason: problem }, assign: { tries } };
    const o = parse(raw) as Plan;
    const plan: Plan = {
      title: String(o.title).trim(),
      sections: o.sections.map((s) => ({
        heading: String(s.heading).trim(),
        bullets: (Array.isArray(s.bullets) ? s.bullets : lines(s.bullets)).map((b) => String(b).trim()).filter(Boolean),
      })),
    };
    return { event: "outlined", assign: { plan, tries: 0, outlineProblem: NONE } };
  },
);

export const ApproveOutline = observe({ watch: ["form:outlineReview"] }, (d) => {
  const r = d.get("form:outlineReview") as Request | undefined;
  if (r?.status === "declined")
    return { event: "cancelled", assign: { status: CANCELLED_AT_OUTLINE, outlineDecision: DECLINED } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  const comments = String(v.comments ?? "").trim();
  if (v.decision === SEND_BACK && !comments) return { event: "unclear", assign: { outlineNote: SAY_WHAT } };
  if (v.decision === SEND_BACK)
    return {
      event: "sendBack",
      facts: { reason: comments },
      assign: { outlineDecision: SEND_BACK, outlineComments: comments, outlineNote: NONE, tries: 0 },
    };
  return { event: "approve", assign: { outlineDecision: APPROVE, outlineNote: NONE } };
});

// The join: every child of this round (spawn keys in `pending`) has ended on `published`.
export const Write = observe({ watch: ["job:*", "var:pending"] }, (d) => {
  const keys = (d.get("var:pending") as string[] | undefined) ?? [];
  const jobs = keys.map((k) => d.get(`job:${k}`) as Job | undefined);
  return keys.length && jobs.every((j) => j?.status === "done") ? "written" : undefined;
});

export const Collect = observe({ watch: ["state:visit"] }, () => "collected");

export const Frame = observe({ watch: ["file:/intro.md", "file:/conclusion.md"] }, (d) => {
  const intro = String(d.get("file:/intro.md") ?? "").trim();
  const conclusion = String(d.get("file:/conclusion.md") ?? "").trim();
  return intro && conclusion ? "framed" : undefined;
});

export const Assemble = observe({ watch: ["state:visit"] }, () => "assembled");

// Approve, or changes to named sections (numbers or headings); a request naming no known section,
// or saying nothing about what to change, is asked again.
export const FinalApproval = observe({ watch: ["form:final", "var:plan"] }, (d) => {
  const r = d.get("form:final") as Request | undefined;
  if (r?.status === "declined")
    return { event: "cancelled", assign: { status: CANCELLED_AT_FINAL, finalDecision: DECLINED } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === APPROVE) return { event: "approved", assign: { finalDecision: APPROVE, finalNote: NONE } };
  const plan = d.get("var:plan") as Plan | undefined;
  const headings = (plan?.sections ?? []).map((s) => norm(s.heading));
  const names = String(v.sections ?? "")
    .split(/[\n,;]/)
    .map((s) => s.trim())
    .filter(Boolean);
  const picked: number[] = [];
  for (const name of names) {
    const n = /^\d+$/.test(name) ? Number(name) : headings.indexOf(norm(name.replace(/^\d+[.)]\s*/, ""))) + 1;
    if (!(n >= 1 && n <= headings.length)) return { event: "unusable", assign: { finalNote: NAME_SECTIONS } };
    if (!picked.includes(n)) picked.push(n);
  }
  const comments = String(v.comments ?? "").trim();
  if (!picked.length || !comments) return { event: "unusable", assign: { finalNote: NAME_SECTIONS } };
  return {
    event: "changes",
    assign: {
      finalDecision: CHANGES,
      redo: picked.sort((a, b) => a - b),
      changeRequest: comments,
      finalNote: NONE,
    },
  };
});

export const Abandon = observe({ watch: ["state:visit"] }, () => "abandoned");
