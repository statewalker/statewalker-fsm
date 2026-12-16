// CodeReview triggers: one per leaf. Event names are the only string literals returned;
// every other string is a constant.
import { observe } from "@statewalker/fsm-process.core/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };
type Job = { status: string; outcome?: { status: string; event?: string } };

const DECLINED = "declined";
const ANSWERED = "answered";
const OK = "ok";
const BAD_REF = "badRef";
const EMPTY = "empty";
const NONE = "none";
const PATH = "path";
const UNREADABLE = "unreadable";
const DONE = "done";

// A decision from data: was a fixed point given at the start?
export const CheckFixedPoint = observe({ watch: ["var:fixedPoint", "state:visit"] }, (d) => {
  const given = ((d.get("var:fixedPoint") as string | undefined) ?? "").trim();
  return given
    ? { event: "given", assign: { fixedPointRoute: "given" } }
    : { event: "missing", assign: { fixedPointRoute: "missing" } };
});

// Asked until the answer is a ref (a ref has no spaces); a decline cancels.
export const AskFixedPoint = observe({ watch: ["form:fixedPoint"] }, (d) => {
  const r = d.get("form:fixedPoint") as Request | undefined;
  if (r?.status === DECLINED) return "cancelled";
  if (r?.status !== ANSWERED) return undefined;
  const ref = String(r.answer?.value?.ref ?? "").trim();
  if (!ref || /\s/.test(ref)) {
    const reason = `"${ref}" is not a ref: give a commit SHA, branch, tag or HEAD~n, without spaces.`;
    return { event: "unusable", facts: { reason } };
  }
  return { event: "answered", assign: { fixedPoint: ref } };
});

// The agent's verdict on the fixed point.
export const ResolveDiff = observe({ watch: ["var:diffStatus"] }, (d) => {
  const status = d.get("var:diffStatus") as string | undefined;
  if (status === OK) return "pinned";
  if (status === BAD_REF) return "badRef";
  if (status === EMPTY) return "emptyDiff";
  return undefined;
});

export const FindSpec = observe({ watch: ["var:specSource", "file:/spec.md"] }, (d) => {
  const source = d.get("var:specSource") as string | undefined;
  if (source === undefined) return undefined;
  if (source === NONE) return "notFound";
  return d.get("file:/spec.md") ? "found" : undefined;
});

// A choice with text: a path (asked again when empty), none, or a decline.
export const AskSpec = observe({ watch: ["form:spec", "var:specRound"] }, (d) => {
  const r = d.get("form:spec") as Request | undefined;
  if (r?.status === DECLINED) return "cancelled";
  if (r?.status !== ANSWERED) return undefined;
  const v = r.answer?.value ?? {};
  if (v.decision === NONE) return { event: "none", assign: { specAnswer: NONE } };
  const path = String(v.path ?? "").trim();
  if (v.decision !== PATH || !path) {
    return { event: "unusable", facts: { reason: "You chose to give a path but gave none." } };
  }
  const round = ((d.get("var:specRound") as number | undefined) ?? 0) + 1;
  return { event: "path", assign: { specPathAsked: path, specRound: round, specAnswer: PATH } };
});

// Fires only on this round's answer: readRound must echo specRound.
export const ReadSpec = observe({ watch: ["var:readRound", "var:specRound", "var:specRead", "file:/spec.md"] }, (d) => {
  if (d.get("var:readRound") !== d.get("var:specRound")) return undefined;
  const read = d.get("var:specRead") as string | undefined;
  if (read === UNREADABLE) {
    return { event: "unreadable", facts: { reason: "The spec at that path could not be read; give another path, or say there is none." } };
  }
  return read === OK && d.get("file:/spec.md") ? "read" : undefined;
});

export const FindStandards = observe({ watch: ["var:standards", "file:/standards.md"] }, (d) =>
  d.get("var:standards") !== undefined && d.get("file:/standards.md") ? "ready" : undefined,
);

// The join over the reviews spawned (one or two keys).
export const Review = observe({ watch: ["job:*", "var:pending"] }, (d) => {
  const keys = (d.get("var:pending") as string[] | undefined) ?? [];
  const jobs = keys.map((k) => d.get(`job:${k}`) as Job | undefined);
  return keys.length && jobs.every((j) => j?.status === DONE) ? "reviewed" : undefined;
});

export const Aggregate = observe({ watch: ["var:summary", "file:/report.md"] }, (d) =>
  d.get("var:summary") && d.get("file:/report.md") ? "reported" : undefined,
);
