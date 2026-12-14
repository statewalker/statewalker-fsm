// The Report process's triggers: one per leaf. Loops (brief, outline, final changes) count their
// rounds in variables these triggers assign; agent and code states are matched to the current
// round by a stamp they write.
import { observe } from "@statewalker/fsm-process.core/triggers";

type Request = { status: string; answer?: { action: string; value?: Record<string, any>; reason?: string } };
type Job = { status: string; outcome?: { status: string; event?: string } };
type Outline = { title: string; sections: { heading: string; bullets: string[] }[] };

const MAX_QUESTIONS = 8;
const DECISION_APPROVE = "approve";
const DECISION_SEND_BACK = "sendBack";
const DECISION_CHANGES = "changes";

const lines = (s: string | undefined) =>
  (s ?? "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

export const Brief = observe({ watch: ["form:brief"] }, (d) => {
  const r = d.get("form:brief") as Request | undefined;
  if (r?.status === "declined") return "abandoned";
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  const questions = lines(v.questions);
  if (questions.length === 0 || questions.length > MAX_QUESTIONS) {
    return {
      event: "unusable",
      facts: { reason: `Give one to eight questions, one per line (you gave ${questions.length}).` },
    };
  }
  return { event: "briefed", assign: { brief: { subject: v.subject, audience: v.audience, questions } } };
});

export const Propose = observe(
  { watch: ["var:outline", "var:outlineStamp", "var:outlineRevision", "file:/outline.md"] },
  (d) => {
    const revision = (d.get("var:outlineRevision") as number | undefined) ?? 0;
    const ok = d.get("var:outline") && d.get("file:/outline.md") && d.get("var:outlineStamp") === revision;
    return ok ? "proposed" : undefined;
  },
);

export const Approve = observe({ watch: ["form:outline", "var:outlineRevision"] }, (d) => {
  const r = d.get("form:outline") as Request | undefined;
  if (r?.status === "declined") return "abandoned";
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === DECISION_APPROVE) return { event: "approve", assign: { outlineDecision: v } };
  if (v.decision === DECISION_SEND_BACK) {
    const revision = (d.get("var:outlineRevision") as number | undefined) ?? 0;
    const reason = (v.comments as string | undefined) || "The requester sent the outline back without comments.";
    return { event: "sendBack", facts: { reason }, assign: { outlineDecision: v, outlineRevision: revision + 1 } };
  }
  return undefined;
});

export const Approved = observe({ watch: ["state:visit"] }, () => "outlined");

// The join: this visit's section children, by spawn key, all done.
export const Sections = observe({ watch: ["job:*", "var:pending", "state:visit"] }, (d) => {
  const visit = d.get("state:visit") as number;
  const keys = (d.get("var:pending") as string[] | undefined) ?? [];
  if (!keys.length || !keys.every((k) => k.endsWith(`-v${visit}`))) return undefined;
  const jobs = keys.map((k) => d.get(`job:${k}`) as Job | undefined);
  return jobs.every((j) => j?.status === "done") ? "written" : undefined;
});

export const Collect = observe({ watch: ["var:collectedVisit", "state:visit"] }, (d) =>
  d.get("var:collectedVisit") === d.get("state:visit") ? "collected" : undefined,
);

export const Frame = observe(
  { watch: ["var:framedRound", "var:reportRound", "file:/intro.md", "file:/conclusion.md"] },
  (d) => {
    const round = (d.get("var:reportRound") as number | undefined) ?? 0;
    const ok = d.get("file:/intro.md") && d.get("file:/conclusion.md") && d.get("var:framedRound") === round;
    return ok ? "framed" : undefined;
  },
);

export const Join = observe({ watch: ["var:joinedVisit", "state:visit"] }, (d) =>
  d.get("var:joinedVisit") === d.get("state:visit") ? "assembled" : undefined,
);

// Final approval: approve, or changes to named sections (numbers or headings). A change request
// naming no section of the outline is asked again.
export const Final = observe({ watch: ["form:final", "var:outline", "var:reportRound"] }, (d) => {
  const r = d.get("form:final") as Request | undefined;
  if (r?.status === "declined") return "abandoned";
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === DECISION_APPROVE) return { event: "approved", assign: { finalDecision: v } };
  if (v.decision !== DECISION_CHANGES) return undefined;
  const outline = d.get("var:outline") as Outline | undefined;
  const headings = (outline?.sections ?? []).map((s) => s.heading.trim().toLowerCase());
  const named = String(v.sections ?? "")
    .split(/[,\n]/)
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  const slots = new Set<number>();
  for (const name of named) {
    const n = Number(name);
    if (Number.isInteger(n) && n >= 1 && n <= headings.length) slots.add(n);
    else {
      const i = headings.indexOf(name);
      if (i >= 0) slots.add(i + 1);
    }
  }
  if (slots.size === 0) {
    return {
      event: "unusable",
      facts: { reason: `Name the sections to change by number (1-${headings.length}) or heading.` },
    };
  }
  const round = (d.get("var:reportRound") as number | undefined) ?? 0;
  return {
    event: "changes",
    facts: { reason: String(v.comments ?? "") },
    assign: {
      finalDecision: v,
      redo: [...slots].sort((a, b) => a - b),
      changeRequest: String(v.comments ?? ""),
      reportRound: round + 1,
    },
  };
});
