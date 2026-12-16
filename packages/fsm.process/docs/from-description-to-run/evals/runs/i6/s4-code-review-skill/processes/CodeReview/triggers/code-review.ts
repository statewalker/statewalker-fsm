// CodeReview's triggers: one per leaf. Event names are returned only by the exported triggers.
import { observe } from "@statewalker/fsm-process.core/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };
type Job = { status: string; outcome?: { status: string; event?: string } };

const OK = "ok";
const BAD_REF = "badRef";
const EMPTY = "emptyDiff";
const FOUND = "found";

export const Tracker = observe({ watch: ["var:tracker", "form:tracker"] }, (d) => {
  const r = d.get("form:tracker") as Request | undefined;
  if (r?.status === "declined") return "notConfigured";
  if (r?.status === "answered") return { event: "answered", assign: { tracker: r.answer?.value?.tracker } };
  return d.get("var:tracker") ? "configured" : undefined;
});

export const FixedPoint = observe({ watch: ["var:fixedPoint", "form:fixedPoint"] }, (d) => {
  const r = d.get("form:fixedPoint") as Request | undefined;
  if (r?.status === "declined") return "cancelled";
  if (r?.status === "answered") return { event: "answered", assign: { fixedPoint: r.answer?.value?.fixedPoint } };
  return d.get("var:fixedPoint") ? "given" : undefined;
});

// The agent's status picks the end; the first search round starts here.
export const Pin = observe({ watch: ["var:pinStatus"] }, (d) => {
  const s = d.get("var:pinStatus") as string | undefined;
  if (s === OK) return { event: "pinned", assign: { specRound: 1 } };
  if (s === BAD_REF) return "badRef";
  if (s === EMPTY) return "emptyDiff";
  return undefined;
});

// Fires only on the answer for this round (foundRound, the agent's echo, equals specRound).
export const FindSpec = observe({ watch: ["var:specStatus", "var:foundRound", "var:specRound", "var:specMissReason"] }, (d) => {
  const round = d.get("var:specRound") as number | undefined;
  if (round === undefined || Number(d.get("var:foundRound")) !== round) return undefined;
  const status = d.get("var:specStatus") as string | undefined;
  if (status === FOUND) return "found";
  if (status === undefined) return undefined;
  const reason = (d.get("var:specMissReason") as string | undefined) ?? "No spec was found.";
  return { event: "notFound", facts: { reason } };
});

const PATH = "path";
export const AskSpec = observe({ watch: ["form:askSpec", "var:specRound"] }, (d) => {
  const r = d.get("form:askSpec") as Request | undefined;
  if (r?.status === "declined") return "cancelled";
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision !== PATH) return { event: "noSpec", assign: { specAnswer: v } };
  const where = String(v.where ?? "").trim();
  if (!where) return { event: "unusable", facts: { reason: "You chose to give a path but left it empty." }, assign: { specAnswer: v } };
  const round = ((d.get("var:specRound") as number | undefined) ?? 1) + 1;
  return { event: "given", assign: { specHint: where, specAnswer: v, specRound: round } };
});

export const FindStandards = observe({ watch: ["var:standardsSources"] }, (d) => {
  const list = d.get("var:standardsSources");
  return Array.isArray(list) ? "listed" : undefined;
});

export const RunReviews = observe({ watch: ["job:*", "var:pending"] }, (d) => {
  const keys = (d.get("var:pending") as string[] | undefined) ?? [];
  const jobs = keys.map((k) => d.get(`job:${k}`) as Job | undefined);
  return keys.length && jobs.every((j) => j?.status === "done") ? "reviewed" : undefined;
});

export const Aggregate = observe({ watch: ["file:/review.md"] }, (d) => (d.get("file:/review.md") ? "reported" : undefined));
