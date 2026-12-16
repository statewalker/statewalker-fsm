// Report's triggers: the requester's forms, the agents' round stamps, the join over this round's
// Section children, and the code states.
import { observe } from "@statewalker/fsm-process.core/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };
type Job = { status: string; outcome?: { status: string; event?: string } };
type Outline = { title: string; sections: { heading: string; bullets: string[] }[] };

const MAX_QUESTIONS = 8;
const NO_COMMENT = "The requester sent it back without a comment.";
const NO_CHANGE_COMMENT = "The requester asked for changes without a comment.";

const parse = (v: unknown) => {
  if (typeof v !== "string") return v;
  try {
    return JSON.parse(v);
  } catch {
    return undefined;
  }
};

export const Brief = observe({ watch: ["form:brief"] }, (d) => {
  const r = d.get("form:brief") as Request | undefined;
  if (r?.status === "declined") return "abandoned";
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  const questions = String(v.questions ?? "")
    .split("\n")
    .map((q: string) => q.trim())
    .filter(Boolean);
  if (questions.length < 1 || questions.length > MAX_QUESTIONS) {
    const reason = `${questions.length} questions were given: give one to eight questions, one per line.`;
    return { event: "unusable", facts: { reason } };
  }
  return {
    event: "briefed",
    assign: { brief: { subject: v.subject, audience: v.audience, questions } },
  };
});

export const Propose = observe(
  { watch: ["var:outline", "var:outlineRound", "var:outlineRevisions", "file:/outline.md"] },
  (d) => {
    const round = Number(d.get("var:outlineRound"));
    const expected = Number(d.get("var:outlineRevisions") ?? 0) + 1;
    const outline = parse(d.get("var:outline")) as Outline | undefined;
    return round === expected && outline?.sections?.length && d.get("file:/outline.md")
      ? "outlined"
      : undefined;
  },
);

export const OutlineReview = observe({ watch: ["form:outline", "var:outlineRevisions"] }, (d) => {
  const r = d.get("form:outline") as Request | undefined;
  if (r?.status === "declined") return "abandoned";
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "approve") return { event: "outlineApproved", assign: { outlineDecision: v } };
  const n = Number(d.get("var:outlineRevisions") ?? 0);
  return {
    event: "sentBack",
    facts: { reason: v.comment || NO_COMMENT },
    assign: { outlineDecision: v, outlineRevisions: n + 1 },
  };
});

// The join: every spawn key of this round is done. A failed child sends `childFailed` first.
export const WriteSections = observe({ watch: ["job:*", "var:pending"] }, (d) => {
  const keys = (d.get("var:pending") as string[] | undefined) ?? [];
  const jobs = keys.map((k) => d.get(`job:${k}`) as Job | undefined);
  return keys.length && jobs.every((j) => j?.status === "done") ? "written" : undefined;
});

export const Collect = observe({ watch: ["state:visit"] }, () => "collected");

export const Frame = observe(
  { watch: ["var:framedRound", "var:reportRound", "file:/introduction.md", "file:/conclusion.md"] },
  (d) =>
    Number(d.get("var:framedRound")) === Number(d.get("var:reportRound")) &&
    d.get("file:/introduction.md") &&
    d.get("file:/conclusion.md")
      ? "framed"
      : undefined,
);

export const Compose = observe({ watch: ["state:visit"] }, () => "assembled");

export const FinalReview = observe({ watch: ["form:final", "var:outline"] }, (d) => {
  const r = d.get("form:final") as Request | undefined;
  if (r?.status === "declined") return "abandoned";
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "approve") return { event: "approved", assign: { finalDecision: v.decision } };
  const count = (parse(d.get("var:outline")) as Outline | undefined)?.sections?.length ?? 0;
  const named = String(v.sections ?? "")
    .split(/[,\s]+/)
    .filter(Boolean);
  const redo = [...new Set(named.map(Number))].sort((a, b) => a - b);
  const valid =
    named.length > 0 && redo.every((n) => Number.isInteger(n) && n >= 1 && n <= count);
  if (!valid) {
    const reason = `Name the sections to change by number, from 1 to ${count} ("${v.sections ?? ""}" was given).`;
    return { event: "unusable", facts: { reason } };
  }
  const changes = v.comments || NO_CHANGE_COMMENT;
  return {
    event: "changes",
    facts: { reason: changes },
    assign: { redo, changes, finalDecision: v.decision },
  };
});
