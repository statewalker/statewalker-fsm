// CodeReview triggers: decisions on the start parameters, the user's forms, checks on each agent's
// outputs, the join over the two review children, and the report check.
import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { action: string; value?: Record<string, any>; reason?: string } };
type Job = { status: string; outcome?: { status?: string; event?: string } };

const blank = (v: unknown) => typeof v !== "string" || v.trim() === "";
const norm = (v: unknown) => String(v ?? "").replace(/["'`\s]/g, "");

export const CheckTracker = observe({ watch: ["var:tracker"] }, (d) =>
  blank(d.get("var:tracker")) ? "missing" : "given",
);

export const AskTracker = observe({ watch: ["form:tracker"] }, (d) => {
  const r = d.get("form:tracker") as Request | undefined;
  if (r?.status === "declined") return { event: "unconfigured", assign: { trackerNote: "" } };
  if (r?.status !== "answered") return undefined;
  const path = r.answer?.value?.path;
  if (blank(path)) return { event: "unusable", assign: { trackerNote: "The path was blank: give the tracker doc's path." } };
  return { event: "given", assign: { tracker: String(path).trim(), trackerNote: "" } };
});

export const CheckFixedPoint = observe({ watch: ["var:fixedPoint"] }, (d) =>
  blank(d.get("var:fixedPoint")) ? "missing" : "given",
);

export const AskFixedPoint = observe({ watch: ["form:fixedPoint"] }, (d) => {
  const r = d.get("form:fixedPoint") as Request | undefined;
  if (r?.status === "declined") return { event: "cancelled", assign: { status: "withdrawn", fixedPointNote: "" } };
  if (r?.status !== "answered") return undefined;
  const ref = r.answer?.value?.ref;
  if (blank(ref)) return { event: "unusable", assign: { fixedPointNote: "The fixed point was blank: name a commit, branch or tag." } };
  return { event: "given", assign: { fixedPoint: String(ref).trim(), fixedPointNote: "" } };
});

export const Pin = observe({ watch: ["var:pinResult", "var:diffCommand", "var:commits"] }, (d) => {
  const result = norm(d.get("var:pinResult"));
  if (result === "badRef") return "badRef";
  if (result === "emptyDiff") return "emptyDiff";
  if (result === "ok" && !blank(d.get("var:diffCommand")) && !blank(d.get("var:commits"))) return "pinned";
  return "failed";
});

export const FindSpec = observe({ watch: ["var:specSource", "file:/spec.md", "var:specPath"] }, (d) => {
  const source = norm(d.get("var:specSource"));
  const specPath = d.get("var:specPath") as string | undefined;
  if (source === "none") {
    const askNote = blank(specPath)
      ? "No spec was found in the commit messages' issues or under docs/, specs/ or .scratch/."
      : `No spec was found at ${specPath}.`;
    return { event: "notFound", assign: { askNote } };
  }
  if (["issue", "path", "file"].includes(source) && !blank(d.get("file:/spec.md"))) {
    return { event: "found", assign: { askNote: "" } };
  }
  return "failed";
});

export const AskSpec = observe({ watch: ["form:spec"] }, (d) => {
  const r = d.get("form:spec") as Request | undefined;
  if (r?.status === "declined") return { event: "declined", assign: { specAnswer: "declined", askNote: "" } };
  if (r?.status !== "answered") return undefined;
  const v = r.answer?.value ?? {};
  if (v.decision === "none") return { event: "noSpec", assign: { specAnswer: "none", askNote: "" } };
  if (blank(v.path)) return { event: "unusable", assign: { askNote: "You chose a path but left it blank." } };
  return { event: "given", assign: { specPath: String(v.path).trim(), specAnswer: "path" } };
});

export const FindStandards = observe({ watch: ["var:standardsFiles"] }, (d) => {
  let v = d.get("var:standardsFiles") as unknown;
  if (typeof v === "string") {
    try { v = JSON.parse(v); } catch { return "failed"; }
  }
  if (!Array.isArray(v) || !v.every((p) => typeof p === "string" && p.trim() !== "")) return "failed";
  return { event: "listed", assign: { standardsList: v.map((p: string) => p.trim()) } };
});

export const Review = observe({ watch: ["job:*", "var:pending"] }, (d) => {
  const keys = (d.get("var:pending") as string[] | undefined) ?? [];
  const jobs = keys.map((k) => [k, d.get(`job:${k}`) as Job | undefined] as const);
  const bad = jobs.find(([, j]) => j?.status === "done" && j.outcome?.event === "checkFailed");
  if (bad) return { event: "checkFailed", assign: { failedAxis: bad[0] } };
  return keys.length && jobs.every(([, j]) => j?.status === "done") ? "reviewed" : undefined;
});

export const Aggregate = observe({ watch: ["file:/report.md"] }, (d) => {
  const text = (d.get("file:/report.md") as string | undefined) ?? "";
  return /^## Standards$/m.test(text) && /^## Spec$/m.test(text) && /^Summary: /m.test(text) ? "reported" : undefined;
});
