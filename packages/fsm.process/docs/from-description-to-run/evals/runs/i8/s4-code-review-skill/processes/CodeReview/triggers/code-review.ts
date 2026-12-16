// CodeReview's triggers: one per leaf. Decisions on parameters, forms, checks on the agents' outputs,
// the join over the two review sub-agents.
import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };
type Job = { status: string; outcome?: { status: string; event?: string } };

const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const lines = (v: unknown) => text(v).split("\n").map((l) => l.trim()).filter(Boolean);
const MAX_TRIES = 3;

export const CheckTracker = observe({ watch: ["var:tracker"] }, (d) =>
  text(d.get("var:tracker")) ? "given" : "missing",
);

export const AskTracker = observe({ watch: ["form:tracker"] }, (d) => {
  const r = d.get("form:tracker") as Request | undefined;
  if (r?.status === "declined") return "notConfigured";
  const tracker = text(r?.answer?.value?.tracker);
  return r?.status === "answered" && tracker ? { event: "provided", assign: { tracker } } : undefined;
});

export const CheckFixedPoint = observe({ watch: ["var:fixedPoint"] }, (d) =>
  text(d.get("var:fixedPoint")) ? "given" : "missing",
);

export const AskFixedPoint = observe({ watch: ["form:fixedPoint"] }, (d) => {
  const r = d.get("form:fixedPoint") as Request | undefined;
  if (r?.status === "declined") return "cancelled";
  const fixedPoint = text(r?.answer?.value?.fixedPoint);
  return r?.status === "answered" && fixedPoint ? { event: "provided", assign: { fixedPoint } } : undefined;
});

// The diff command must be the three-dot form on this fixed point; a resolved pin needs commits.
export const Pin = observe(
  { watch: ["var:pinStatus", "var:diffCommand", "var:commits", "var:fixedPoint"] },
  (d) => {
    const status = d.get("var:pinStatus");
    if (status === undefined) return undefined;
    if (status === "badRef") return "badRef";
    if (status === "emptyDiff") return "emptyDiff";
    const fp = text(d.get("var:fixedPoint"));
    const cmd = text(d.get("var:diffCommand"));
    if (status === "resolved" && cmd === `git diff ${fp}...HEAD` && lines(d.get("var:commits")).length)
      return "resolved";
    return "failed";
  },
);

const SOURCES = ["issue", "path", "file"];
export const FindSpec = observe(
  { watch: ["var:specSource", "file:/spec.md", "var:specPath"] },
  (d) => {
    const source = d.get("var:specSource");
    if (source === undefined) return undefined;
    if (source === "none") {
      const tried = text(d.get("var:specPath"));
      const specNote = tried ? `No spec was found at ${tried}.` : "";
      return { event: "notFound", assign: { specNote, standardsTries: 0 } };
    }
    if (SOURCES.includes(source as string) && text(d.get("file:/spec.md")))
      return { event: "found", assign: { standardsTries: 0 } };
    return "failed";
  },
);

export const AskSpec = observe({ watch: ["form:spec"] }, (d) => {
  const r = d.get("form:spec") as Request | undefined;
  if (r?.status === "declined")
    return { event: "declined", assign: { specAnswer: "declined", askNote: "", standardsTries: 0 } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "none")
    return { event: "noSpec", assign: { specAnswer: "none", askNote: "", standardsTries: 0 } };
  const path = text(v.path);
  if (!path)
    return {
      event: "unusable",
      facts: { reason: "You chose a path but gave none." },
      assign: { specAnswer: "path", askNote: "You chose a path but gave none. Give the path, or say there isn't one." },
    };
  return { event: "path", assign: { specPath: path, specAnswer: "path", askNote: "" } };
});

// Every conventions file that exists must be on the list (bounded: three tries, then failed).
export const FindStandards = observe(
  { watch: ["var:standardsFiles", "var:conventionFiles", "var:standardsTries"] },
  (d) => {
    const listed = lines(d.get("var:standardsFiles"));
    if (d.get("var:standardsFiles") === undefined) return undefined;
    const conventions = lines(d.get("var:conventionFiles"));
    const missing = conventions.filter((c) => !listed.includes(c));
    if (listed.length && !missing.length) return "listed";
    const tries = ((d.get("var:standardsTries") as number | undefined) ?? 0) + 1;
    if (tries >= MAX_TRIES) return "failed";
    const reason = missing.length
      ? `${missing.join(", ")} exists in the repository but is not in standardsFiles.`
      : "standardsFiles lists no file.";
    return { event: "incomplete", facts: { reason }, assign: { standardsTries: tries } };
  },
);

// The join: every sub-agent started this visit has ended (a failed one sends childFailed first).
export const Review = observe({ watch: ["job:*", "var:pending"] }, (d) => {
  const keys = (d.get("var:pending") as string[] | undefined) ?? [];
  const jobs = keys.map((k) => d.get(`job:${k}`) as Job | undefined);
  return keys.length && jobs.every((j) => j?.status === "done") ? "reviewed" : undefined;
});

export const Aggregate = observe({ watch: ["file:/review.md"] }, (d) =>
  d.get("file:/review.md") ? "reported" : undefined,
);
