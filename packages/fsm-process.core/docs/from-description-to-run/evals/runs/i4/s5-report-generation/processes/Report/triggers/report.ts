// The Report process's triggers.
import { observe } from "@statewalker/fsm-process.core/triggers";

type Request = { status: string; answer?: { action: string; value?: Record<string, any>; reason?: string } };
type Job = { status: string; outcome?: { status: string; event?: string } };
type Outline = { title: string; sections: { heading: string; bullets: string[] }[] };

const MAX_QUESTIONS = 8;
const NO_COMMENT = "The requester gave no comment.";

// Brief: one to eight questions, one per line; a decline abandons the report.
export const Brief = observe({ watch: ["form:brief"] }, (d) => {
  const r = d.get("form:brief") as Request | undefined;
  if (r?.status === "declined") return "abandoned";
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  const questions = String(v.questions ?? "")
    .split("\n")
    .map((q) => q.trim())
    .filter(Boolean);
  if (questions.length < 1 || questions.length > MAX_QUESTIONS)
    return {
      event: "unusable",
      facts: { reason: `Give one to eight questions, one per line (you gave ${questions.length}).` },
    };
  return { event: "briefed", assign: { brief: { subject: v.subject, audience: v.audience, questions } } };
});

// Propose: the agent's outline for this round, one section per question.
export const Propose = observe(
  { watch: ["var:outline", "var:outlinedRound", "var:outlineRound", "file:/outline.md"] },
  (d) => {
    const outline = d.get("var:outline") as Outline | undefined;
    const round = (d.get("var:outlineRound") as number | undefined) ?? 0;
    return outline?.sections?.length && d.get("var:outlinedRound") === round && d.get("file:/outline.md")
      ? "proposed"
      : undefined;
  },
);

// Approve: approve, send back with comments (a new round), or decline.
export const Approve = observe({ watch: ["form:outlineReview", "var:outlineRound"] }, (d) => {
  const r = d.get("form:outlineReview") as Request | undefined;
  if (r?.status === "declined") return "abandoned";
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "approve") return { event: "outlined", assign: { outlineDecision: v } };
  const round = (d.get("var:outlineRound") as number | undefined) ?? 0;
  return {
    event: "revise",
    facts: { reason: v.comments || NO_COMMENT },
    assign: { outlineDecision: v, outlineRound: round + 1 },
  };
});

// Write: the join over this round's sections, by spawn key.
export const Write = observe({ watch: ["job:*", "var:pending"] }, (d) => {
  const keys = (d.get("var:pending") as string[] | undefined) ?? [];
  const jobs = keys.map((k) => d.get(`job:${k}`) as Job | undefined);
  return keys.length && jobs.every((j) => j?.status === "done") ? "written" : undefined;
});

// Gather and Join: code states, done when their handler stamped this visit.
export const Gather = observe({ watch: ["var:gathered", "state:visit"] }, (d) =>
  d.get("var:gathered") === d.get("state:visit") ? "gathered" : undefined,
);

export const Frame = observe(
  { watch: ["var:framedFor", "var:gathered", "file:/intro.md", "file:/conclusion.md"] },
  (d) =>
    d.get("var:framedFor") === d.get("var:gathered") && d.get("file:/intro.md") && d.get("file:/conclusion.md")
      ? "framed"
      : undefined,
);

export const Join = observe({ watch: ["var:assembled", "state:visit"] }, (d) =>
  d.get("var:assembled") === d.get("state:visit") ? "assembled" : undefined,
);

// Final: approve; changes to named sections (by number or heading); a decline abandons.
export const Final = observe({ watch: ["form:final", "var:outline"] }, (d) => {
  const r = d.get("form:final") as Request | undefined;
  if (r?.status === "declined") return "abandoned";
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "approve") return { event: "approved", assign: { finalDecision: v } };
  const sections = (d.get("var:outline") as Outline | undefined)?.sections ?? [];
  const names = String(v.sections ?? "")
    .split(/[,\n]/)
    .map((s) => s.trim())
    .filter(Boolean);
  const slots: number[] = [];
  const unknown: string[] = [];
  for (const name of names) {
    const n = Number(name);
    const i = Number.isInteger(n) && n >= 1 && n <= sections.length
      ? n - 1
      : sections.findIndex((s) => s.heading.toLowerCase() === name.toLowerCase());
    if (i < 0) unknown.push(name);
    else if (!slots.includes(i + 1)) slots.push(i + 1);
  }
  if (!slots.length || unknown.length)
    return {
      event: "unusable",
      facts: {
        reason: `Name the sections to change by number (1 to ${sections.length}) or heading${unknown.length ? `; not found: ${unknown.join(", ")}` : ""}.`,
      },
    };
  return {
    event: "changes",
    facts: { reason: v.comments || NO_COMMENT },
    assign: { finalDecision: v, redo: slots.sort((a, b) => a - b), changeRequest: v.comments || NO_COMMENT },
  };
});
