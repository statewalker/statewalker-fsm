// CodeReview triggers: one per leaf. Values a trigger assigns are kept in constants (P2).
import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };
type Job = { status: string; outcome?: { status: string; event?: string } };

const DECLINED = "declined";
const NONE = "none";
const FOUND = "found";
const NO_PATH = "You chose a path but gave none: give the spec's path in the repository, or choose none.";
const NOTHING_FOUND =
  "No spec was found: no issue reference in the commits, no spec path given, and no spec under docs/, specs/ or .scratch/ matching the branch.";
const SOURCES = ["issue", "path", "file"];

export const CheckTracker = observe({ watch: ["var:tracker", "state:visit"], }, (d) =>
  d.get("var:tracker") ? "configured" : "missing",
);

export const AskTracker = observe({ watch: ["form:tracker"] }, (d) => {
  const r = d.get("form:tracker") as Request | undefined;
  if (r?.status === "declined") return "notConfigured";
  const doc = r?.status === "answered" ? (r.answer?.value?.trackerDoc as string | undefined) : undefined;
  return doc ? { event: "configured", assign: { tracker: doc } } : undefined;
});

export const CheckFixedPoint = observe({ watch: ["var:fixedPoint", "state:visit"] }, (d) =>
  d.get("var:fixedPoint") ? "given" : "missing",
);

export const AskFixedPoint = observe({ watch: ["form:fixedPoint"] }, (d) => {
  const r = d.get("form:fixedPoint") as Request | undefined;
  if (r?.status === "declined") return { event: "notPinned", assign: { pinStatus: DECLINED } };
  const fp = r?.status === "answered" ? (r.answer?.value?.fixedPoint as string | undefined) : undefined;
  return fp ? { event: "given", assign: { fixedPoint: fp } } : undefined;
});

// The fixed point resolves and the diff is non-empty (pinned), or not (notPinned); anything else fails.
export const Pin = observe(
  { watch: ["var:pinStatus", "var:diffCommand", "var:commits"] },
  (d) => {
    const status = d.get("var:pinStatus") as string | undefined;
    if (status === undefined) return undefined;
    if (status === "badRef" || status === "emptyDiff") return "notPinned";
    const diff = d.get("var:diffCommand");
    const commits = d.get("var:commits");
    const okDiff = typeof diff === "string" && /^git diff \S+\.\.\.HEAD$/.test(diff.trim());
    const okCommits = typeof commits === "string" && commits.trim().length > 0;
    return status === "ok" && okDiff && okCommits ? "pinned" : "failed";
  },
);

// The agent's stamp (searchedRound) must answer this round; then found / notFound, anything else fails.
export const FindSpec = observe(
  { watch: ["var:searchedRound", "var:specRound", "var:specSource", "var:specRef", "var:specPath", "file:/spec.md"] },
  (d) => {
    const round = (d.get("var:specRound") as number | undefined) ?? 1;
    if (d.get("var:searchedRound") !== round) return undefined;
    const source = d.get("var:specSource") as string | undefined;
    const text = (d.get("file:/spec.md") as string | undefined) ?? "";
    const ref = d.get("var:specRef");
    if (source && SOURCES.includes(source) && text.trim() && typeof ref === "string" && ref)
      return { event: "found", assign: { specStatus: FOUND } };
    if (source === NONE) {
      const path = d.get("var:specPath") as string | undefined;
      return { event: "notFound", assign: { specNote: path ? `${path} was not found in the repository.` : NOTHING_FOUND } };
    }
    return "failed";
  },
);

// Asked until given: a path, "none", or a decline (treated as no spec).
export const AskSpec = observe({ watch: ["form:spec", "var:specRound"] }, (d) => {
  const r = d.get("form:spec") as Request | undefined;
  if (r?.status === "declined") return { event: "noSpec", assign: { specStatus: DECLINED } };
  if (r?.status !== "answered") return undefined;
  const v = r.answer?.value ?? {};
  if (v.decision === NONE) return { event: "noSpec", assign: { specStatus: NONE } };
  const path = typeof v.path === "string" ? v.path.trim().replace(/^\/+/, "") : "";
  if (!path) return { event: "unusable", assign: { specNote: NO_PATH } };
  const round = (d.get("var:specRound") as number | undefined) ?? 1;
  return { event: "given", assign: { specPath: path, specRound: round + 1, specNote: "" } };
});

export const FindStandards = observe({ watch: ["var:standardsFiles"] }, (d) => {
  const files = d.get("var:standardsFiles");
  if (files === undefined) return undefined;
  const ok = Array.isArray(files) && files.every((f) => typeof f === "string" && f && !f.startsWith("/"));
  return ok ? "listed" : "failed";
});

// Join: every sub-agent started this visit has published.
export const Reviews = observe({ watch: ["job:*", "var:pending"] }, (d) => {
  const keys = (d.get("var:pending") as string[] | undefined) ?? [];
  const jobs = keys.map((k) => d.get(`job:${k}`) as Job | undefined);
  return keys.length && jobs.every((j) => j?.status === "done") ? "reviewed" : undefined;
});

export const Aggregate = observe({ watch: ["file:/review.md"] }, (d) =>
  d.get("file:/review.md") ? "reported" : undefined,
);
