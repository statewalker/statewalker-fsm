// CodeReview's triggers: one per leaf, named as the state.
import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { value?: any; reason?: string } };
type Job = { status: string; outcome?: { status: string; event?: string } };

const PIN_STATUSES = ["ok", "badRef", "emptyDiff"];
const SPEC_SOURCES = ["issue", "argument", "file", "answer", "none"];
const MANDATORY = ["CODING_STANDARDS.md", "CONTRIBUTING.md"];
const NO = "none";

const str = (v: unknown) => (v === undefined || v === null ? "" : String(v));
const bare = (v: unknown) => str(v).replace(/["'`\s]/g, "");
const list = (v: unknown): unknown => (typeof v === "string" && "[{".includes(v.trim().charAt(0)) ? JSON.parse(v) : v);
const asList = (v: unknown): string[] | undefined => {
  try {
    const l = list(v);
    if (Array.isArray(l)) return l.map((x) => String(x).trim()).filter(Boolean);
    if (typeof l === "string") return l.split(/[\n,]/).map((x) => x.trim()).filter(Boolean);
  } catch { /* not JSON */ }
  return undefined;
};
const clean = (p: string) => p.replace(/^\.\//, "");

export const Tracker = observe({ watch: ["var:trackerDoc"] }, (d) =>
  str(d.get("var:trackerDoc")).trim() ? { event: "given", assign: { route: "given" } } : { event: "missing", assign: { route: "ask" } },
);

export const AskTracker = observe({ watch: ["form:tracker"] }, (d) => {
  const r = d.get("form:tracker") as Request | undefined;
  if (r?.status === "declined") return { event: "trackerSkipped", assign: { trackerStatus: "skipped" } };
  if (r?.status !== "answered") return undefined;
  const doc = str(r.answer?.value?.trackerDoc).trim();
  if (!doc) return { event: "trackerSkipped", assign: { trackerStatus: "skipped" } };
  return { event: "provided", assign: { trackerDoc: doc, trackerStatus: "provided" } };
});

export const FixedPoint = observe({ watch: ["var:fixedPoint"] }, (d) =>
  str(d.get("var:fixedPoint")).trim() ? { event: "given", assign: { route: "given" } } : { event: "missing", assign: { route: "ask" } },
);

// Asked until given: a blank answer comes back with a note.
export const AskFixedPoint = observe({ watch: ["form:fixedPoint"] }, (d) => {
  const r = d.get("form:fixedPoint") as Request | undefined;
  if (r?.status === "declined") return { event: "cancelled", assign: { status: "cancelled" } };
  if (r?.status !== "answered") return undefined;
  const v = str(r.answer?.value?.fixedPoint).trim();
  if (!v) return { event: "unusable", assign: { note: "Give a fixed point: a commit SHA, branch, tag or HEAD~N." } };
  return { event: "answered", assign: { fixedPoint: v, note: "" } };
});

export const Resolve = observe({ watch: ["var:pinStatus", "var:baseSha", "var:commits", "var:changedFiles", "var:resolveTries"] }, (d) => {
  const status = bare(d.get("var:pinStatus"));
  const problems: string[] = [];
  if (!PIN_STATUSES.includes(status)) problems.push(`pinStatus must be one of ${PIN_STATUSES.join(", ")}, not "${status}"`);
  if (status === "badRef") return { event: "badRef", assign: { resolveTries: 0 }, facts: { reason: "The fixed point does not resolve." } };
  if (status === "emptyDiff") return { event: "emptyDiff", assign: { resolveTries: 0 }, facts: { reason: "The diff since the fixed point is empty." } };
  const sha = bare(d.get("var:baseSha")).toLowerCase();
  const files = asList(d.get("var:changedFiles"));
  const commits = str(d.get("var:commits")).trim();
  if (status === "ok") {
    if (!/^[0-9a-f]{40}$/.test(sha)) problems.push(`baseSha must be the full 40-character hex sha, not "${sha}"`);
    if (!files?.length) problems.push("changedFiles must list the changed files (an empty diff is pinStatus emptyDiff)");
    if (!commits) problems.push("commits must hold the git log <fixed point>..HEAD --oneline text");
  }
  if (!problems.length) return { event: "pinned", assign: { resolveTries: 0, pin: { sha, commits, files } } };
  const tries = Number(d.get("var:resolveTries") ?? 0) + 1;
  const reason = `Check: ${problems.join("; ")}.`;
  return tries >= 3 ? { event: "checkFailed", facts: { reason } } : { event: "revise", facts: { reason }, assign: { resolveTries: tries } };
});

export const FindSpec = observe({ watch: ["var:specSource", "var:specFrom", "file:/spec.md", "var:specTries"] }, (d) => {
  const source = bare(d.get("var:specSource")).toLowerCase();
  const problems: string[] = [];
  if (!SPEC_SOURCES.includes(source)) problems.push(`specSource must be one of ${SPEC_SOURCES.join(", ")}, not "${source}"`);
  else if (source === NO) return { event: "notFound", assign: { specTries: 0 } };
  else {
    if (!str(d.get("file:/spec.md")).trim()) problems.push("spec.md is empty: an empty file is no spec (specSource none)");
    if (!str(d.get("var:specFrom")).trim()) problems.push("specFrom must name the issue or path the spec came from");
  }
  if (!problems.length) return { event: "specFound", assign: { specTries: 0, specStatus: "found" } };
  const tries = Number(d.get("var:specTries") ?? 0) + 1;
  const reason = `Check: ${problems.join("; ")}.`;
  return tries >= 3 ? { event: "checkFailed", facts: { reason } } : { event: "revise", facts: { reason }, assign: { specTries: tries } };
});

// A path goes back to FindSpec in specAnswer; a person's new input clears FindSpec's counter.
export const AskSpec = observe({ watch: ["form:spec"] }, (d) => {
  const r = d.get("form:spec") as Request | undefined;
  if (r?.status === "declined") return { event: "specDeclined", assign: { specStatus: "declined", note: "" } };
  if (r?.status !== "answered") return undefined;
  const v = r.answer?.value ?? {};
  if (v.decision === NO) return { event: "noSpec", assign: { specStatus: "none", note: "" } };
  const path = str(v.path).trim();
  if (!path) return { event: "unusable", assign: { note: "Give the spec's path, or choose none." } };
  return { event: "specGiven", assign: { specAnswer: path, specTries: 0, note: "" } };
});

export const NoSpec = observe({ watch: ["state:visit"] }, () => "specSkipped");

export const FindStandards = observe({ watch: ["var:standardsFiles", "var:mandatoryFound", "var:standardsTries"] }, (d) => {
  const files = asList(d.get("var:standardsFiles"));
  const mandatory = asList(d.get("var:mandatoryFound"));
  const problems: string[] = [];
  if (!files) problems.push("standardsFiles must be a JSON array of repo-relative paths");
  if (!mandatory) problems.push("mandatoryFound must be a JSON array");
  else {
    const odd = mandatory.filter((m) => !MANDATORY.includes(clean(m)));
    if (odd.length) problems.push(`mandatoryFound may hold only ${MANDATORY.join(" and ")}, not ${odd.join(", ")}`);
    const lacking = mandatory.map(clean).filter((m) => MANDATORY.includes(m) && !(files ?? []).map(clean).includes(m));
    if (lacking.length) problems.push(`${lacking.join(" and ")} exists, so it must be in standardsFiles`);
  }
  if (!problems.length) return { event: "standardsListed", assign: { standardsTries: 0, standardsList: (files ?? []).map(clean) } };
  const tries = Number(d.get("var:standardsTries") ?? 0) + 1;
  const reason = `Check: ${problems.join("; ")}.`;
  return tries >= 3 ? { event: "checkFailed", facts: { reason } } : { event: "revise", facts: { reason }, assign: { standardsTries: tries } };
});

// The join: every key spawned this visit done. A failed child never reaches it (childFailed comes first).
export const Reviews = observe({ watch: ["job:*", "var:pending"] }, (d) => {
  const keys = (d.get("var:pending") as string[] | undefined) ?? [];
  const ended = (j?: Job) => j?.status === "done" && j.outcome?.status !== "failed";
  return keys.length && keys.every((k) => ended(d.get(`job:${k}`) as Job | undefined)) ? "reviewed" : undefined;
});

export const Aggregate = observe({ watch: ["file:/review.md"] }, (d) => (str(d.get("file:/review.md")).includes("\nSummary:") ? "reported" : undefined));
