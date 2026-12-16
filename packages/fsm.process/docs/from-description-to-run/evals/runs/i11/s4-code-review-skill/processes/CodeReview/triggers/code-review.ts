// CodeReview's triggers: decisions on the start parameters, the forms, the checks on each agent's
// outputs (bounded: three failed checks end on checkFailed), the join over the two axes.
import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { action: string; value?: Record<string, any>; reason?: string } };
type Job = { status: string; outcome?: { status: string; event?: string } };

const blank = (v: unknown) => typeof v !== "string" || v.trim() === "";
const lines = (v: unknown): string[] =>
  String(v ?? "")
    .split(/[\n,]/)
    .map((s) => s.replace(/[`*"'\s]/g, "").replace(/^\.\//, ""))
    .filter((s) => s && s.toLowerCase() !== "none");
const SPEC_SOURCES = ["issue", "argument", "file", "none"];
const ROOT_DOCS = ["CODING_STANDARDS.md", "CONTRIBUTING.md"];

export const HasFixedPoint = observe({ watch: ["var:fixedPoint"] }, (d) =>
  blank(d.get("var:fixedPoint")) ? { event: "missing", assign: { pinTries: 0 } } : { event: "given", assign: { pinTries: 0 } },
);

export const AskFixedPoint = observe({ watch: ["form:fixedPoint"] }, (d) => {
  const r = d.get("form:fixedPoint") as Request | undefined;
  if (r?.status === "declined") return { event: "cancelled", assign: { status: "withdrawn", note: "" } };
  if (r?.status !== "answered") return undefined;
  const fp = r.answer?.value?.fixedPoint;
  if (blank(fp)) return { event: "unusable", assign: { note: "The fixed point was blank: name a commit, branch or tag." } };
  return { event: "fixedPointGiven", assign: { fixedPoint: String(fp).trim(), note: "", pinTries: 0 } };
});

export const PinFixedPoint = observe(
  { watch: ["var:resolvedSha", "var:filesChanged", "var:diffCommand", "var:commitList", "var:pinTries"] },
  (d) => {
    const tries = (d.get("var:pinTries") as number | undefined) ?? 0;
    const sha = String(d.get("var:resolvedSha") ?? "").replace(/["'`\s]/g, "").toLowerCase();
    const files = Number(String(d.get("var:filesChanged") ?? "").trim());
    const problems: string[] = [];
    if (sha !== "none" && !/^[0-9a-f]{40}$/.test(sha))
      problems.push(`resolvedSha "${sha}" is neither a bare 40-character hex SHA nor none`);
    if (!Number.isInteger(files) || files < 0) problems.push("filesChanged is not a whole number");
    if (sha !== "none" && blank(d.get("var:diffCommand"))) problems.push("diffCommand is empty");
    if (problems.length) {
      if (tries >= 2) return { event: "checkFailed", assign: { pinProblem: problems.join("; ") } };
      return { event: "retry", assign: { pinTries: tries + 1 }, facts: { reason: problems.join("; ") } };
    }
    if (sha === "none") return { event: "badRef", assign: { stopReason: "The fixed point does not resolve." } };
    if (files === 0) return { event: "emptyDiff", assign: { stopReason: "The diff since the fixed point is empty." } };
    return { event: "pinned", assign: { pinTries: 0 } };
  },
);

export const TrackerGiven = observe({ watch: ["var:trackerDoc"] }, (d) =>
  blank(d.get("var:trackerDoc"))
    ? { event: "trackerMissing", assign: { findTries: 0 } }
    : { event: "trackerKnown", assign: { findTries: 0 } },
);

export const AskTracker = observe({ watch: ["form:tracker"] }, (d) => {
  const r = d.get("form:tracker") as Request | undefined;
  if (r?.status === "declined") return { event: "noTracker", assign: { trackerAnswer: "declined", findTries: 0 } };
  if (r?.status !== "answered") return undefined;
  return {
    event: "trackerGiven",
    assign: { trackerDoc: String(r.answer?.value?.trackerDoc).trim(), trackerAnswer: "given", findTries: 0 },
  };
});

export const FindSpec = observe({ watch: ["var:specSource", "file:/spec.md", "var:findTries"] }, (d) => {
  const tries = (d.get("var:findTries") as number | undefined) ?? 0;
  const source = String(d.get("var:specSource") ?? "").replace(/["'`\s]/g, "").toLowerCase();
  const text = d.get("file:/spec.md") as string | undefined;
  const problems: string[] = [];
  if (!SPEC_SOURCES.includes(source)) problems.push(`specSource "${source}" is not one of issue, argument, file, none`);
  else if (source !== "none" && blank(text)) problems.push(`specSource is ${source} but spec.md is empty`);
  if (problems.length) {
    if (tries >= 2) return { event: "checkFailed", assign: { findProblem: problems.join("; ") } };
    return { event: "retry", assign: { findTries: tries + 1 }, facts: { reason: problems.join("; ") } };
  }
  return source === "none"
    ? { event: "noSpecFound", assign: { specKind: "none" } }
    : { event: "specFound", assign: { specKind: source, stdTries: 0 } };
});

export const AskSpec = observe({ watch: ["form:spec"] }, (d) => {
  const r = d.get("form:spec") as Request | undefined;
  if (r?.status === "declined") return { event: "declined", assign: { specAnswer: "declined", note: "", stdTries: 0 } };
  if (r?.status !== "answered") return undefined;
  const v = r.answer?.value ?? {};
  if (v.decision === "none") return { event: "noSpec", assign: { specAnswer: "none", note: "", stdTries: 0 } };
  if (blank(v.specPath))
    return { event: "unusable", assign: { note: "You chose path but gave no path: give the spec's path, or choose none." } };
  return {
    event: "pathGiven",
    assign: { specPath: String(v.specPath).trim(), specAnswer: "path", note: "", findTries: 0 },
  };
});

export const FindStandards = observe({ watch: ["var:standardsFiles", "var:rootDocs", "var:stdTries"] }, (d) => {
  const tries = (d.get("var:stdTries") as number | undefined) ?? 0;
  const files = lines(d.get("var:standardsFiles"));
  const roots = lines(d.get("var:rootDocs"));
  const problems: string[] = [];
  const strange = roots.filter((r) => !ROOT_DOCS.includes(r));
  if (strange.length) problems.push(`rootDocs may name only CODING_STANDARDS.md and CONTRIBUTING.md, not ${strange.join(", ")}`);
  const missing = roots.filter((r) => ROOT_DOCS.includes(r) && !files.includes(r));
  if (missing.length) problems.push(`${missing.join(" and ")} exists at the repository root but is not in standardsFiles`);
  if (problems.length) {
    if (tries >= 2) return { event: "checkFailed", assign: { stdProblem: problems.join("; ") } };
    return { event: "retry", assign: { stdTries: tries + 1 }, facts: { reason: problems.join("; ") } };
  }
  return { event: "standardsListed", assign: { standardsList: files } };
});

export const Reviews = observe({ watch: ["job:*", "var:pending"] }, (d) => {
  const keys = (d.get("var:pending") as string[] | undefined) ?? [];
  const jobs = keys.map((k) => d.get(`job:${k}`) as Job | undefined);
  return keys.length && jobs.every((j) => j?.status === "done") ? "reviewed" : undefined;
});

export const Aggregate = observe({ watch: ["file:/review.md", "var:summary"] }, (d) =>
  d.get("file:/review.md") && d.get("var:summary") ? "reported" : undefined,
);
