// The Report process's triggers. Agent and code states fire on a round stamp they write
// (outlineVersion, collectedRound, framedRound, composedRound), so a re-visit never fires on the
// previous round's data. People's steps fire on their form, which is per visit.
import { observe } from "@statewalker/fsm-process.core/triggers";

type Request = { status: string; answer?: { action: string; value?: Record<string, any> } };
type Job = { status: string; outcome?: { status: string; event?: string } };
type Outline = { title: string; sections: { heading: string; bullets: string[] }[] };

const MAX_QUESTIONS = 8;
const DONE = "completed";
const PUBLISHED = "published";
const NO_REASON = "The requester gave no comment.";

const answered = (r: Request | undefined) => (r?.status === "answered" ? r.answer?.value : undefined);
const declined = (r: Request | undefined) => r?.status === "declined";

export const Brief = observe({ watch: ["form:brief"] }, (d) => {
  const v = answered(d.get("form:brief") as Request | undefined);
  if (!v) return undefined;
  const questions = String(v.questions ?? "")
    .split(/\r?\n/)
    .map((q) => q.trim())
    .filter(Boolean)
    .slice(0, MAX_QUESTIONS);
  if (!questions.length) return undefined;
  const brief = { subject: String(v.subject), audience: String(v.audience), questions };
  return { event: "briefed", assign: { brief, outlineRound: 1, round: 1 } };
});

export const Propose = observe(
  { watch: ["var:outline", "var:outlineVersion", "var:outlineRound", "file:/outline.md"] },
  (d) => {
    const outline = d.get("var:outline") as Outline | undefined;
    const fresh = d.get("var:outlineVersion") === d.get("var:outlineRound");
    return fresh && outline?.sections?.length && d.get("file:/outline.md") ? "proposed" : undefined;
  },
);

export const ReviewOutline = observe({ watch: ["form:outlineDecision", "var:outlineRound", "var:outline"] }, (d) => {
  const r = d.get("form:outlineDecision") as Request | undefined;
  if (declined(r)) return "abandoned";
  const v = answered(r);
  if (!v) return undefined;
  if (v.decision === "approve") {
    const outline = d.get("var:outline") as Outline;
    const toWrite = outline.sections.map((_, i) => i + 1);
    return { event: "outlineApproved", assign: { outlineDecision: v, toWrite } };
  }
  if (v.decision === "revise") {
    const n = (d.get("var:outlineRound") as number | undefined) ?? 1;
    const reason = (v.comments as string | undefined) || NO_REASON;
    return { event: "revise", facts: { reason }, assign: { outlineDecision: v, outlineRound: n + 1 } };
  }
  return { event: "abandoned", assign: { outlineDecision: v } };
});

// The join over this round's children, by spawn key (set by the handler in `pending`).
export const Sections = observe({ watch: ["job:*", "var:pending"] }, (d) => {
  const keys = (d.get("var:pending") as string[] | undefined) ?? [];
  const jobs = keys.map((k) => d.get(`job:${k}`) as Job | undefined);
  if (!keys.length || jobs.some((j) => !j || j.status === "pending")) return undefined;
  const ok = jobs.every((j) => j?.outcome?.status === DONE && j.outcome.event === PUBLISHED);
  return ok ? "written" : "sectionFailed";
});

export const Collect = observe({ watch: ["var:collectedRound", "var:round"] }, (d) =>
  d.get("var:round") !== undefined && d.get("var:collectedRound") === d.get("var:round") ? "collected" : undefined,
);

export const Frame = observe(
  { watch: ["var:framedRound", "var:round", "file:/intro.md", "file:/conclusion.md"] },
  (d) =>
    d.get("var:framedRound") === d.get("var:round") && d.get("file:/intro.md") && d.get("file:/conclusion.md")
      ? "framed"
      : undefined,
);

export const Compose = observe({ watch: ["var:composedRound", "var:round"] }, (d) =>
  d.get("var:round") !== undefined && d.get("var:composedRound") === d.get("var:round") ? "assembled" : undefined,
);

// Names given by number ("2") or heading (case-insensitive); none recognised: every section.
function resolve(names: string, outline: Outline): number[] {
  const all = outline.sections.map((_, i) => i + 1);
  const picked = new Set<number>();
  for (const raw of names.split(",")) {
    const name = raw.trim().toLowerCase();
    if (!name) continue;
    const n = Number(name);
    if (Number.isInteger(n) && n >= 1 && n <= all.length) picked.add(n);
    else outline.sections.forEach((s, i) => s.heading.toLowerCase() === name && picked.add(i + 1));
  }
  return picked.size ? [...picked].sort((a, b) => a - b) : all;
}

export const FinalApproval = observe({ watch: ["form:finalDecision", "var:outline", "var:round"] }, (d) => {
  const r = d.get("form:finalDecision") as Request | undefined;
  if (declined(r)) return "abandoned";
  const v = answered(r);
  if (!v) return undefined;
  if (v.decision === "approve") return { event: "approved", assign: { finalDecision: v } };
  if (v.decision === "changes") {
    const outline = d.get("var:outline") as Outline;
    const toWrite = resolve(String(v.sections ?? ""), outline);
    const comment = (v.comments as string | undefined) || NO_REASON;
    const changes: Record<string, string> = {};
    for (const slot of toWrite) changes[String(slot)] = comment;
    const round = ((d.get("var:round") as number | undefined) ?? 1) + 1;
    return { event: "changesRequested", facts: { reason: comment }, assign: { finalDecision: v, toWrite, changes, round } };
  }
  return { event: "abandoned", assign: { finalDecision: v } };
});
