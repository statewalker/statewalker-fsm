// CodeReview triggers: one per leaf. Agent states are checked on what they wrote; the spec loop
// (AskSpec -> LoadSpec -> AskSpec) fires only on this round's answer (specLoad.round).
import { observe } from "@statewalker/fsm-process.core/triggers";

type Request = { status: string; answer?: { action: string; value?: Record<string, any>; reason?: string } };
type Pin = { status?: string };
type Job = { status: string };
const GIVEN = "given";
const ASKED = "asked";
const NONE = "none";

export const RouteFixedPoint = observe({ watch: ["var:fixedPoint"] }, (d) => {
  const fp = d.get("var:fixedPoint") as string | undefined;
  return fp && fp.trim()
    ? { event: "given", assign: { fixedPointSource: GIVEN } }
    : { event: "missing", assign: { fixedPointSource: ASKED } };
});

export const AskFixedPoint = observe({ watch: ["form:fixedPoint"] }, (d) => {
  const r = d.get("form:fixedPoint") as Request | undefined;
  if (r?.status === "declined") return "cancelled";
  const fp = r?.status === "answered" ? (r.answer?.value?.fixedPoint as string | undefined) : undefined;
  return fp ? { event: "answered", assign: { fixedPoint: fp.trim() } } : undefined;
});

export const Resolve = observe({ watch: ["var:pin"] }, (d) => {
  const status = (d.get("var:pin") as Pin | undefined)?.status;
  if (status === "ok") return "pinned";
  if (status === "badRef") return "badRef";
  if (status === "emptyDiff") return "emptyDiff";
  return undefined;
});

export const SearchSpec = observe({ watch: ["var:specSearch", "file:/spec.md"] }, (d) => {
  const s = d.get("var:specSearch") as { found?: boolean } | undefined;
  if (!s) return undefined;
  if (s.found) return d.get("file:/spec.md") ? "specFound" : undefined;
  return "notFound";
});

export const AskSpec = observe({ watch: ["form:spec", "state:visit"] }, (d) => {
  const r = d.get("form:spec") as Request | undefined;
  if (r?.status === "declined") return "cancelled";
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "none") return { event: "noSpec", assign: { spec: { source: NONE } } };
  const round = d.get("state:visit") as number;
  return { event: "given", assign: { specRequest: { path: String(v.path ?? "").trim(), round } } };
});

export const LoadSpec = observe({ watch: ["var:specLoad", "var:specRequest", "file:/spec.md"] }, (d) => {
  const l = d.get("var:specLoad") as { round?: number; status?: string; reason?: string } | undefined;
  const r = d.get("var:specRequest") as { round?: number } | undefined;
  if (!l || !r || l.round !== r.round) return undefined;
  if (l.status === "ok") return d.get("file:/spec.md") ? "specFound" : undefined;
  return { event: "unreadable", facts: { reason: l.reason ?? "The spec could not be read." } };
});

export const FindStandards = observe({ watch: ["var:standardsSources"] }, (d) =>
  Array.isArray(d.get("var:standardsSources")) ? "identified" : undefined,
);

export const Reviews = observe({ watch: ["job:*", "var:pending"] }, (d) => {
  const keys = (d.get("var:pending") as string[] | undefined) ?? [];
  const jobs = keys.map((k) => d.get(`job:${k}`) as Job | undefined);
  return keys.length && jobs.every((j) => j?.status === "done") ? "reviewed" : undefined;
});

export const Aggregate = observe({ watch: ["file:/report.md"] }, (d) => (d.get("file:/report.md") ? "reported" : undefined));
