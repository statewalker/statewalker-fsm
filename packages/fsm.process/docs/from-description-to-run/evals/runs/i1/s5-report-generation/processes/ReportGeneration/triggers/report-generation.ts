// ReportGeneration triggers: one per leaf. Each reads only its watched keys.
import { observe } from "@statewalker/fsm-process.core/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };
type Child = { status: string; event?: string };
type Outline = { title?: string; sections?: { heading?: string; bullets?: string[] }[] };

export const Brief = observe({ watch: ["form:brief"] }, (d) => {
  const r = d.get("form:brief") as Request | undefined;
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  const questions: string[] = [];
  for (let i = 1; i <= 8; i++) {
    const q = typeof v[`question${i}`] === "string" ? v[`question${i}`].trim() : "";
    if (q) questions.push(q);
  }
  if (!v.subject || !v.audience || questions.length === 0) return undefined;
  return {
    event: "briefed",
    assign: { brief: v, questions, round: 1, redo: [], feedback: "" },
  };
});

export const ProposeOutline = observe(
  { watch: ["var:outline", "var:questions", "file:/outline.md"] },
  (d) => {
    const o = d.get("var:outline") as Outline | undefined | null;
    const qs = (d.get("var:questions") as string[] | undefined) ?? [];
    if (!o || !d.get("file:/outline.md") || !o.title || !Array.isArray(o.sections)) return undefined;
    if (o.sections.length !== qs.length) return undefined;
    const ok = o.sections.every(
      (s) => !!s.heading && Array.isArray(s.bullets) && s.bullets.length >= 2 && s.bullets.length <= 3,
    );
    return ok ? "outlineProposed" : undefined;
  },
);

export const ReviewOutline = observe({ watch: ["form:outline"] }, (d) => {
  const r = d.get("form:outline") as Request | undefined;
  if (r?.status === "declined") {
    const reason = r.answer?.reason ?? "Cancelled at the outline.";
    return { event: "abandoned", facts: { reason }, assign: { outlineReview: { decision: "cancel", reason } } };
  }
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "approve") return { event: "outlineApproved", assign: { outlineReview: v } };
  // Sent back: clear the outline so the next proposal is checked afresh.
  return {
    event: "outlineReturned",
    facts: { reason: v.comment ?? "The requester gave no comment." },
    assign: { outlineReview: v, outline: null },
  };
});

export const Sections = observe({ watch: ["child:*", "var:pending"] }, (d) => {
  const pending = (d.get("var:pending") as string[] | undefined) ?? [];
  if (pending.length === 0) return undefined;
  // child:* lists instances (root.1, root.2…) in spawn order: this round's are the last ones.
  const all = d.list("child:");
  if (all.length < pending.length) return undefined;
  const kids = all.slice(all.length - pending.length).map((c) => d.get(`child:${c.name}`) as Child | undefined);
  if (kids.some((k) => !k || k.status === "running")) return undefined;
  return kids.every((k) => k!.status === "completed") ? "sectionsWritten" : undefined;
});

export const GatherSections = observe(
  { watch: ["file:/body.md", "file:/appendix.md", "var:gatheredRound", "var:round"] },
  (d) =>
    d.get("file:/body.md") && d.get("file:/appendix.md") && d.get("var:gatheredRound") === d.get("var:round")
      ? "gathered"
      : undefined,
);

export const WriteFrame = observe(
  { watch: ["file:/intro.md", "file:/conclusion.md", "var:frameRound", "var:round"] },
  (d) =>
    d.get("file:/intro.md") && d.get("file:/conclusion.md") && d.get("var:frameRound") === d.get("var:round")
      ? "framed"
      : undefined,
);

export const JoinReport = observe({ watch: ["file:/report.md", "var:reportRound", "var:round"] }, (d) =>
  d.get("file:/report.md") && d.get("var:reportRound") === d.get("var:round") ? "assembled" : undefined,
);

export const FinalApproval = observe({ watch: ["form:final", "var:round", "var:outline"] }, (d) => {
  const r = d.get("form:final") as Request | undefined;
  if (r?.status === "declined") {
    const reason = r.answer?.reason ?? "Cancelled at the final approval.";
    return { event: "abandoned", facts: { reason }, assign: { finalReview: { decision: "cancel", reason } } };
  }
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "approve") return { event: "approved", assign: { finalReview: v } };
  const n = ((d.get("var:outline") as Outline | undefined)?.sections ?? []).length;
  const named = String(v.sections ?? "")
    .split(/[,\s]+/)
    .map((s) => Number.parseInt(s, 10))
    .filter((i) => Number.isInteger(i) && i >= 1 && i <= n);
  // No valid section named: rework every section (decision 8 in MAPPING.md).
  const redo = named.length ? [...new Set(named)].sort((a, b) => a - b) : Array.from({ length: n }, (_, i) => i + 1);
  const round = ((d.get("var:round") as number | undefined) ?? 1) + 1;
  const feedback = String(v.comments ?? "Revise this section.");
  return { event: "changesRequested", facts: { reason: feedback }, assign: { finalReview: v, round, redo, feedback } };
});
