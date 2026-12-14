// CodeReview triggers: each turns one observed fact into one event.
import { observe } from "@statewalker/fsm-process.core/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };
type Child = { process: string; status: string; event?: string };
const answered = (r: Request | undefined) => (r?.status === "answered" ? r.answer?.value : undefined);
const hasSpec = (source: unknown, skipped: unknown) =>
  typeof source === "string" && source !== "" && source !== "none" && skipped !== true;

export const Intake = observe({ watch: ["form:request"] }, (d) => {
  const v = answered(d.get("form:request") as Request | undefined);
  if (!v) return undefined;
  const request = { fixedPoint: v.fixedPoint ?? "", specPath: v.specPath ?? "", trackerDoc: v.trackerDoc ?? "" };
  const point = String(request.fixedPoint).trim();
  return point
    ? { event: "pointGiven", assign: { request, fixedPoint: point } }
    : { event: "pointMissing", assign: { request, fixedPoint: "" } };
});

export const AskFixedPoint = observe({ watch: ["form:fixedPoint"] }, (d) => {
  const v = answered(d.get("form:fixedPoint") as Request | undefined);
  const point = v?.fixedPoint ? String(v.fixedPoint).trim() : "";
  return point ? { event: "pointAnswered", assign: { fixedPoint: point } } : undefined;
});

export const CaptureDiff = observe({ watch: ["var:resolved", "var:diffEmpty"] }, (d) => {
  const resolved = d.get("var:resolved");
  if (resolved === false) return "diffCaptured";
  return resolved === true && typeof d.get("var:diffEmpty") === "boolean" ? "diffCaptured" : undefined;
});

export const CheckDiff = observe({ watch: ["var:resolved", "var:diffEmpty"] }, (d) => {
  if (d.get("var:resolved") !== true) return { event: "badRef", assign: { diffCheck: "badRef" } };
  if (d.get("var:diffEmpty") === true) return { event: "emptyDiff", assign: { diffCheck: "emptyDiff" } };
  return { event: "diffReady", assign: { diffCheck: "ready" } };
});

export const CheckTracker = observe({ watch: ["var:request"] }, (d) => {
  const r = d.get("var:request") as { trackerDoc?: string } | undefined;
  if (!r) return undefined;
  const notices = r.trackerDoc
    ? []
    : ["No issue tracker was provided: run `/setup-matt-pocock-skills`. Issue references were not fetched."];
  return { event: "trackerChecked", assign: { notices } };
});

export const FindSpec = observe({ watch: ["var:specSource"] }, (d) =>
  typeof d.get("var:specSource") === "string" ? "specSearched" : undefined,
);

export const CheckSpec = observe({ watch: ["var:specSource"] }, (d) => {
  const s = d.get("var:specSource");
  if (typeof s !== "string") return undefined;
  return s !== "" && s !== "none"
    ? { event: "specFound", assign: { specStatus: "found" } }
    : { event: "specNotFound", assign: { specStatus: "notFound" } };
});

export const AskSpec = observe({ watch: ["form:specLocation"] }, (d) => {
  const r = d.get("form:specLocation") as Request | undefined;
  if (r?.status === "declined") return { event: "specMissing", assign: { specSkipped: true, specAnswer: "" } };
  const v = answered(r);
  if (!v) return undefined;
  const location = v.location ? String(v.location).trim() : "";
  return v.none === true || !location
    ? { event: "specMissing", assign: { specSkipped: true, specAnswer: "" } }
    : { event: "specLocated", assign: { specAnswer: location, specSkipped: false } };
});

export const FindStandards = observe({ watch: ["var:standardsFiles"] }, (d) =>
  Array.isArray(d.get("var:standardsFiles")) ? "sourcesReady" : undefined,
);

export const RunReviews = observe(
  { watch: ["child:*", "var:specSource", "var:specSkipped"] },
  (d) => {
    const wanted = ["StandardsReview", ...(hasSpec(d.get("var:specSource"), d.get("var:specSkipped")) ? ["SpecReview"] : [])];
    const kids = d.list("child:").map((c) => d.get(`child:${c.name}`) as Child);
    const done = wanted.map((p) => kids.find((k) => k.process === p && k.status === "completed"));
    if (done.some((k) => !k)) return undefined;
    const reviews = Object.fromEntries(wanted.map((p, i) => [p, done[i]!.event]));
    return { event: "reviewsDone", assign: { reviews } };
  },
);

export const Assemble = observe({ watch: ["file:/report.md"] }, (d) =>
  d.get("file:/report.md") ? "assembled" : undefined,
);

export const Summarize = observe({ watch: ["var:summary", "file:/report.md"] }, (d) => {
  const summary = d.get("var:summary");
  const report = d.get("file:/report.md");
  return typeof summary === "string" && summary && typeof report === "string" && report.includes(summary)
    ? "reported"
    : undefined;
});
