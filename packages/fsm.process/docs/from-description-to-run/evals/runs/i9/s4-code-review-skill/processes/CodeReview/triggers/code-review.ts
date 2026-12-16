// CodeReview triggers: one per leaf.
import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };
type Job = { status: string; outcome?: { status: string; event?: string } };

const blank = (v: unknown) => typeof v !== "string" || v.trim() === "";

export const CheckTracker = observe({ watch: ["var:tracker"] }, (d) =>
  blank(d.get("var:tracker"))
    ? { event: "missing", assign: { trackerRoute: "missing" } }
    : { event: "given", assign: { trackerRoute: "given" } },
);

export const AskTracker = observe({ watch: ["form:tracker"] }, (d) => {
  const r = d.get("form:tracker") as Request | undefined;
  if (r?.status === "declined") return { event: "notConfigured", assign: { trackerNote: "" } };
  if (r?.status !== "answered") return undefined;
  const tracker = r.answer?.value?.tracker;
  if (blank(tracker)) return { event: "unclear", assign: { trackerNote: "The tracker doc path was blank." } };
  return { event: "provided", assign: { tracker: String(tracker).trim(), trackerNote: "" } };
});

export const CheckFixedPoint = observe({ watch: ["var:fixedPoint"] }, (d) =>
  blank(d.get("var:fixedPoint"))
    ? { event: "missing", assign: { fixedPointRoute: "missing" } }
    : { event: "given", assign: { fixedPointRoute: "given" } },
);

export const AskFixedPoint = observe({ watch: ["form:fixedPoint"] }, (d) => {
  const r = d.get("form:fixedPoint") as Request | undefined;
  if (r?.status === "declined") return { event: "badRef", assign: { pinError: "withdrawn", fixedPointNote: "" } };
  if (r?.status !== "answered") return undefined;
  const ref = r.answer?.value?.ref;
  if (blank(ref)) return { event: "unclear", assign: { fixedPointNote: "The fixed point was blank." } };
  return { event: "provided", assign: { fixedPoint: String(ref).trim(), fixedPointNote: "" } };
});

// The agent's status decides; the diff and log commands are captured once, here, from the fixed point.
export const Pin = observe({ watch: ["var:pinStatus", "var:commits", "var:fixedPoint"] }, (d) => {
  const status = d.get("var:pinStatus");
  if (status === undefined) return undefined;
  const s = String(status).replace(/["'\s]/g, "");
  const fp = String(d.get("var:fixedPoint")).trim();
  if (s === "badRef") return { event: "badRef", assign: { pinError: "badRef" } };
  if (s === "emptyDiff") return { event: "emptyDiff", assign: { pinError: "emptyDiff" } };
  const commits = d.get("var:commits");
  if (s === "ok" && !blank(commits))
    return {
      event: "pinned",
      assign: { diffCommand: `git diff ${fp}...HEAD`, logCommand: `git log ${fp}..HEAD --oneline` },
    };
  return { event: "failed", facts: { reason: `pinStatus "${s}" is not ok, badRef or emptyDiff, or ok came with no commits` } };
});

const SOURCES = ["issue", "argument", "file", "none"];
export const FindSpec = observe({ watch: ["var:specSource", "var:searched", "file:/spec.md"] }, (d) => {
  const raw = d.get("var:specSource");
  if (raw === undefined) return undefined;
  const source = String(raw).replace(/["'\s]/g, "");
  const searched = String(d.get("var:searched") ?? "");
  if (!SOURCES.includes(source)) return { event: "failed", facts: { reason: `specSource "${source}" is not one of issue, argument, file, none` } };
  if (source === "none") return { event: "notFound", facts: { reason: searched }, assign: { specFound: false } };
  const spec = d.get("file:/spec.md") as string | undefined;
  if (blank(spec)) return { event: "failed", facts: { reason: `specSource is ${source} but spec.md is empty` } };
  return { event: "found", assign: { specFound: true } };
});

export const AskSpec = observe({ watch: ["form:spec"] }, (d) => {
  const r = d.get("form:spec") as Request | undefined;
  if (r?.status === "declined") return { event: "noSpec", assign: { specAnswer: "declined", specNote: "" } };
  if (r?.status !== "answered") return undefined;
  const v = r.answer?.value ?? {};
  if (v.decision === "none") return { event: "noSpec", assign: { specAnswer: "none", specNote: "" } };
  if (blank(v.path)) return { event: "unclear", assign: { specNote: "You chose a path but gave none." } };
  return { event: "pathGiven", assign: { specPath: String(v.path).trim(), specAnswer: "path", specNote: "" } };
});

export const FindStandards = observe({ watch: ["var:standards"] }, (d) => {
  const raw = d.get("var:standards");
  if (raw === undefined) return undefined;
  const lines = String(raw).split("\n").map((l) => l.trim()).filter(Boolean);
  const bad = lines.filter((l) => l !== "none" && (l.startsWith("/") || l.includes("..")));
  if (!lines.length || bad.length)
    return { event: "failed", facts: { reason: `standards must list relative paths in the repository, one per line: ${bad.join(", ") || "empty"}` } };
  return "listed";
});

export const Review = observe({ watch: ["job:*", "var:pending"] }, (d) => {
  const keys = (d.get("var:pending") as string[] | undefined) ?? [];
  const jobs = keys.map((k) => d.get(`job:${k}`) as Job | undefined);
  return keys.length && jobs.every((j) => j?.status === "done") ? "reviewed" : undefined;
});

export const Aggregate = observe({ watch: ["var:summary", "file:/review.md"] }, (d) =>
  d.get("var:summary") && d.get("file:/review.md") ? "reported" : undefined,
);
