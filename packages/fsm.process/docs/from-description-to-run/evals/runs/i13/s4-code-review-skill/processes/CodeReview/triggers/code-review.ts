// CodeReview's triggers: routers on parameters, the user's forms, checks of the agents' outputs,
// the join over the reviewers and the end once review.md is written.
import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };
type Job = { status: string; outcome?: { status: string; event?: string } };

const HEX40 = /^[0-9a-f]{40}$/;
const REQUIRED_STANDARDS = ["CODING_STANDARDS.md", "CONTRIBUTING.md"];
const parse = (v: unknown): unknown => (typeof v === "string" && /^[[{]/.test(v.trim()) ? JSON.parse(v) : v);
const list = (v: unknown): string[] | undefined => {
  const p = parse(v);
  if (Array.isArray(p)) return p.map((x) => String(x).trim()).filter(Boolean);
  if (typeof p === "string") return p.split(/[\n,]/).map((x) => x.trim()).filter(Boolean);
  return undefined;
};
const word = (v: unknown) => String(v ?? "").replace(/["'`\s]/g, "").toLowerCase();
const strip = (p: string) => p.replace(/^\.?\//, "");

export const HasFixedPoint = observe({ watch: ["var:fixedPoint"] }, (d) =>
  String(d.get("var:fixedPoint") ?? "").trim() ? "given" : "missing",
);

export const AskFixedPoint = observe({ watch: ["form:fixedPoint"] }, (d) => {
  const r = d.get("form:fixedPoint") as Request | undefined;
  if (r?.status === "declined") return { event: "cancelled", assign: { status: "cancelled" } };
  if (r?.status !== "answered") return undefined;
  return { event: "pinned", assign: { fixedPoint: String(r.answer?.value?.fixedPoint).trim() } };
});

// Done when the fixed point resolves and the diff is non-empty; a bad ref or an empty diff ends here.
export const PinPoint = observe(
  { watch: ["var:pinStatus", "var:baseSha", "var:diffCommand", "var:commitLog", "var:diffFiles", "var:fixedPoint"] },
  (d) => {
    const status = word(d.get("var:pinStatus"));
    if (!status) return undefined;
    if (status === "badref") return "badRef";
    if (status === "emptydiff") return "emptyDiff";
    if (status !== "ok") return "failed";
    const sha = word(d.get("var:baseSha"));
    const cmd = String(d.get("var:diffCommand") ?? "");
    const log = list(d.get("var:commitLog")) ?? [];
    const files = list(d.get("var:diffFiles")) ?? [];
    const fp = String(d.get("var:fixedPoint") ?? "");
    const ok = HEX40.test(sha) && cmd.includes("git diff") && cmd.includes(`${fp}...HEAD`) && log.length > 0 && files.length > 0;
    return ok ? { event: "resolved", assign: { commitList: log.join("\n") } } : "failed";
  },
);

export const HasTracker = observe({ watch: ["var:tracker"] }, (d) =>
  String(d.get("var:tracker") ?? "").trim() ? "given" : "missing",
);

export const AskTracker = observe({ watch: ["form:tracker"] }, (d) => {
  const r = d.get("form:tracker") as Request | undefined;
  if (r?.status === "declined") return { event: "skipped", assign: { trackerAnswer: "declined" } };
  if (r?.status !== "answered") return undefined;
  return { event: "provided", assign: { tracker: String(r.answer?.value?.tracker).trim(), trackerAnswer: "given" } };
});

export const FindSpec = observe({ watch: ["var:specSource", "var:specRef", "file:/spec.md", "var:specHint"] }, (d) => {
  const source = word(d.get("var:specSource"));
  if (!source) return undefined;
  if (source === "none") {
    const hint = String(d.get("var:specHint") ?? "").trim();
    const reason = hint ? `No spec was found at ${hint} either.` : "No spec was found.";
    return { event: "notFound", facts: { reason } };
  }
  const text = String(d.get("file:/spec.md") ?? "").trim();
  const ref = String(d.get("var:specRef") ?? "").trim();
  return ["issue", "path", "file", "asked"].includes(source) && text && ref ? "found" : "failed";
});

export const AskSpec = observe({ watch: ["form:spec"] }, (d) => {
  const r = d.get("form:spec") as Request | undefined;
  if (r?.status === "declined") return { event: "declined", assign: { specAnswer: "declined", note: "" } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "none") return { event: "noSpec", assign: { specAnswer: "none", note: "" } };
  const path = String(v.path ?? "").trim();
  if (!path) return { event: "unclear", assign: { note: "You chose path but gave none: give the spec's path, or choose none." } };
  return { event: "hinted", assign: { specHint: path, specAnswer: "path", note: "" } };
});

// Done when CODING_STANDARDS.md and CONTRIBUTING.md, whenever they exist, are on the list.
export const FindStandards = observe({ watch: ["var:standardsFiles", "var:requiredPresent", "state:visit"] }, (d) => {
  const files = list(d.get("var:standardsFiles"));
  const present = list(d.get("var:requiredPresent"));
  if (!files || !present) return "failed";
  const listed = files.map(strip);
  const missing = present.map(strip).filter((p) => REQUIRED_STANDARDS.includes(p.split("/").pop() ?? "") && !listed.includes(p));
  if (!missing.length) return { event: "listed", assign: { standardsList: listed } };
  if (((d.get("state:visit") as number) ?? 1) >= 3) return { event: "checkFailed", assign: { standardsMissing: missing } };
  return { event: "incomplete", facts: { reason: `Check: ${missing.join(" and ")} exists in the repository but is not on standardsFiles.` } };
});

export const Review = observe({ watch: ["job:*", "var:pending"] }, (d) => {
  const keys = (d.get("var:pending") as string[] | undefined) ?? [];
  const jobs = keys.map((k) => d.get(`job:${k}`) as Job | undefined);
  return keys.length && jobs.every((j) => j?.status === "done") ? "reviewed" : undefined;
});

export const Aggregate = observe({ watch: ["file:/review.md"] }, (d) => (d.get("file:/review.md") ? "reported" : undefined));
