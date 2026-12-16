// CodeReview's triggers: decisions on the parameters, the user's forms, the checks of the agents'
// evidence (Pin, FindSpec, FindStandards), the join over the two reviews, and the report written.
import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };
type Job = { status: string; outcome?: { status: string; event?: string } };

const SOURCE = /^(issue #\d+|argument \S.*|file \S.*|user \S.*|none)$/;
const NOT_FOUND = "No spec was found in the commit messages, the arguments, or docs/, specs/, .scratch/";
const asList = (v: unknown): string[] | undefined => {
  if (v === undefined || v === null) return undefined;
  const parsed = typeof v === "string" && /^[[{]/.test(v.trim()) ? JSON.parse(v) : v;
  if (Array.isArray(parsed)) return parsed.map((p) => String(p).trim().replace(/^\.\//, "")).filter(Boolean);
  return String(parsed).split(/[\n,]/).map((p) => p.trim().replace(/^[-*]\s*/, "").replace(/^\.\//, "")).filter(Boolean);
};
const blank = (v: unknown) => typeof v !== "string" || !v.trim();

export const CheckFixedPoint = observe({ watch: ["var:fixedPoint"] }, (d) =>
  blank(d.get("var:fixedPoint"))
    ? { event: "missing", assign: { fixedPointRoute: "missing" } }
    : { event: "given", assign: { fixedPointRoute: "given" } },
);

export const AskFixedPoint = observe({ watch: ["form:fixedPoint"] }, (d) => {
  const r = d.get("form:fixedPoint") as Request | undefined;
  if (r?.status === "declined") return { event: "cancelled", assign: { status: "cancelled" } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  return v ? { event: "answered", assign: { fixedPoint: String(v.fixedPoint).trim() } } : undefined;
});

export const Pin = observe(
  { watch: ["var:baseSha", "var:changedFiles", "var:diffCommand", "var:commits"] },
  (d) => {
    if (d.get("var:diffCommand") === undefined || d.get("var:baseSha") === undefined) return undefined;
    const sha = String(d.get("var:baseSha")).replace(/["'\s]/g, "");
    const c = d.get("var:commits");
    const commitLog = Array.isArray(c) ? c.join("\n") : String(c ?? "").trim();
    if (!sha) return "unresolved";
    if (!/^[0-9a-f]{40}$/i.test(sha)) return "failed";
    if (!(Number(d.get("var:changedFiles")) > 0)) return "emptyDiff";
    return { event: "pinned", assign: { commitLog } };
  },
);

export const CheckTracker = observe({ watch: ["var:trackerDoc"] }, (d) =>
  blank(d.get("var:trackerDoc"))
    ? { event: "missing", assign: { trackerRoute: "missing" } }
    : { event: "given", assign: { trackerRoute: "given" } },
);

export const AskTracker = observe({ watch: ["form:tracker"] }, (d) => {
  const r = d.get("form:tracker") as Request | undefined;
  if (r?.status === "declined") return { event: "skipped", assign: { trackerStatus: "skipped" } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  return v ? { event: "answered", assign: { trackerDoc: String(v.trackerDoc).trim() } } : undefined;
});

export const FindSpec = observe({ watch: ["var:specSource", "file:/spec.md", "var:userSpecPath"] }, (d) => {
  const raw = d.get("var:specSource");
  if (raw === undefined) return undefined;
  const src = String(raw).trim().replace(/^["'`]|["'`]$/g, "");
  if (!SOURCE.test(src)) return "failed";
  if (src === "none") {
    const asked = d.get("var:userSpecPath") as string | undefined;
    return { event: "notFound", facts: { reason: asked ? `${asked} does not exist in the repository` : NOT_FOUND } };
  }
  const text = d.get("file:/spec.md") as string | undefined;
  if (!text?.trim()) return "failed";
  return { event: "found", assign: { specStatus: "found", specFrom: src } };
});

export const AskSpec = observe({ watch: ["form:spec"] }, (d) => {
  const r = d.get("form:spec") as Request | undefined;
  if (r?.status === "declined") return { event: "declined", assign: { specStatus: "declined", specNote: "" } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "none") return { event: "noSpec", assign: { specStatus: "none", specNote: "" } };
  const path = String(v.path ?? "").trim();
  if (!path) return { event: "unclear", assign: { specNote: "You chose to give a path but left it blank: give the spec's path, or choose none." } };
  return { event: "pathGiven", assign: { userSpecPath: path, specNote: "" } };
});

export const FindStandards = observe(
  { watch: ["var:standardsSources", "var:requiredPresent", "state:visit"] },
  (d) => {
    const list = asList(d.get("var:standardsSources"));
    const required = asList(d.get("var:requiredPresent"));
    if (!list || !required) return undefined;
    const missing = required.filter((p) => !list.includes(p));
    if (!missing.length) return { event: "listed", assign: { standardsList: list } };
    const reason = `standardsSources does not list ${missing.join(", ")}, which the repository holds`;
    if (Number(d.get("state:visit")) >= 3) return { event: "checkFailed", assign: { standardsProblem: reason } };
    return { event: "incomplete", facts: { reason } };
  },
);

export const Reviews = observe({ watch: ["job:*", "var:pending"] }, (d) => {
  const keys = (d.get("var:pending") as string[] | undefined) ?? [];
  const jobs = keys.map((k) => d.get(`job:${k}`) as Job | undefined);
  return keys.length && jobs.every((j) => j?.status === "done") ? "reviewed" : undefined;
});

export const Aggregate = observe({ watch: ["file:/review.md"] }, (d) => (d.get("file:/review.md") ? "reported" : undefined));
