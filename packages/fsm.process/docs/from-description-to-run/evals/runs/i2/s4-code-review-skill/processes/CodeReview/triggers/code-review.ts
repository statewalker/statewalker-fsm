// CodeReview triggers. Decisions read variables; agent states are checked by their outputs;
// Review joins this round's sub-agents by spawn key.
import { observe } from "@statewalker/fsm-process.core/triggers";

type Request = { status: string; answer?: { action: string; value?: Record<string, unknown> } };
type Job = { status: string; outcome?: { status: string; event?: string } };

const NOTICE_READY = "Issue tracker provided.";
const NOTICE_SETUP = "No issue tracker was provided: run /setup-matt-pocock-skills, then review again.";
const ROUTE_GIVEN = "given";
const ROUTE_MISSING = "missing";
const PIN_OK = "ok";
const PIN_BAD_REF = "badRef";
const PIN_EMPTY = "emptyDiff";
const SPEC_FOUND = "found";
const SPEC_NOT_FOUND = "notFound";
const ANSWERED = "answered";
const DECLINED = "declined";
const DECISION_PATH = "path";
const DECISION_NONE = "none";
const COMPLETED = "completed";
const PENDING = "pending";

const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");

export const CheckTracker = observe({ watch: ["var:tracker"] }, (d) =>
  text(d.get("var:tracker"))
    ? { event: "ready", assign: { notice: NOTICE_READY } }
    : { event: "setupNeeded", assign: { notice: NOTICE_SETUP } },
);

export const RouteFixedPoint = observe({ watch: ["var:fixedPoint"] }, (d) =>
  text(d.get("var:fixedPoint"))
    ? { event: "given", assign: { fixedPointRoute: ROUTE_GIVEN } }
    : { event: "missing", assign: { fixedPointRoute: ROUTE_MISSING } },
);

export const AskFixedPoint = observe({ watch: ["form:fixedPoint"] }, (d) => {
  const r = d.get("form:fixedPoint") as Request | undefined;
  if (r?.status === DECLINED) return "cancelled";
  const ref = r?.status === ANSWERED ? text(r.answer?.value?.ref) : "";
  return ref ? { event: "answered", assign: { fixedPoint: ref } } : undefined;
});

export const Verify = observe({ watch: ["var:pinStatus", "var:diffCommand", "var:commitList"] }, (d) => {
  const status = d.get("var:pinStatus");
  if (status === PIN_OK) return d.get("var:diffCommand") && d.get("var:commitList") ? "pinned" : undefined;
  if (status === PIN_BAD_REF) return "badRef";
  if (status === PIN_EMPTY) return "emptyDiff";
  return undefined;
});

export const SearchSpec = observe({ watch: ["var:specSearch", "var:specSource"] }, (d) => {
  const status = d.get("var:specSearch");
  if (status === SPEC_FOUND) return text(d.get("var:specSource")) ? "specKnown" : undefined;
  return status === SPEC_NOT_FOUND ? "notFound" : undefined;
});

export const AskSpec = observe({ watch: ["form:spec"] }, (d) => {
  const r = d.get("form:spec") as Request | undefined;
  // specAnswer is required: a decline records it too (rule 1).
  if (r?.status === DECLINED) return { event: "cancelled", assign: { specAnswer: { status: DECLINED, reason: r.answer?.reason } } };
  const value = r?.status === ANSWERED ? r.answer?.value : undefined;
  if (!value) return undefined;
  const where = text(value.where);
  // "path" without a place names no spec: treated as "none" (see RESULT.md, ambiguities).
  if (value.decision === DECISION_PATH && where)
    return { event: "specKnown", assign: { specAnswer: value, specSource: where } };
  return value.decision === DECISION_NONE || value.decision === DECISION_PATH
    ? { event: "noSpec", assign: { specAnswer: value } }
    : undefined;
});

export const FindStandards = observe({ watch: ["var:standardsSources"] }, (d) =>
  typeof d.get("var:standardsSources") === "string" ? "listed" : undefined,
);

export const Review = observe({ watch: ["job:*", "var:pending"] }, (d) => {
  const keys = (d.get("var:pending") as string[] | undefined) ?? [];
  const jobs = keys.map((k) => d.get(`job:${k}`) as Job | undefined);
  if (!keys.length || jobs.some((j) => !j || j.status === PENDING)) return undefined;
  return jobs.every((j) => j?.outcome?.status === COMPLETED) ? "reviewed" : "reviewFailed";
});

export const Aggregate = observe({ watch: ["file:/report.md", "var:summary"] }, (d) =>
  d.get("file:/report.md") && d.get("var:summary") ? "reported" : undefined,
);
