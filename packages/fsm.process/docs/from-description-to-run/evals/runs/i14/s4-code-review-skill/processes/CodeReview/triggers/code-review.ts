// CodeReview's triggers: decisions on the start parameters, the user's forms, checks of the
// reviewer agent's outputs (bounded send-backs), the join over the two sub-agents, and the end.
import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };
type Job = { status: string; outcome?: { status: string; event?: string } };

const SHA = /^[0-9a-f]{40}$/;
const PIN_STATUSES = ["ok", "badRef", "emptyDiff"];
const SPEC_KINDS = ["issue", "path", "file", "none"];
const REQUIRED = ["CODING_STANDARDS.md", "CONTRIBUTING.md"];
const norm = (v: unknown) => String(v ?? "").replace(/["'`\s]/g, "");
const parse = (v: unknown) => (typeof v === "string" && /^[\[{]/.test(v.trim()) ? JSON.parse(v) : v);
const asList = (v: unknown): string[] => {
  const p = parse(v);
  const items = Array.isArray(p) ? p.map(String) : String(p ?? "").split(/[\n,]/);
  return items.map((s) => s.replace(/^[-*\s`]+|[`\s]+$/g, "").replace(/^\.\//, "")).filter(Boolean);
};

export const FixedPointGiven = observe({ watch: ["var:fixedPoint"] }, (d) => {
  const fp = d.get("var:fixedPoint") as string | undefined;
  return fp?.trim()
    ? { event: "given", assign: { route: "given" } }
    : { event: "missing", assign: { route: "missing" } };
});

export const AskFixedPoint = observe({ watch: ["form:fixedPoint"] }, (d) => {
  const r = d.get("form:fixedPoint") as Request | undefined;
  if (r?.status === "declined") return { event: "cancelled", assign: { status: "cancelled" } };
  return r?.status === "answered"
    ? { event: "given", assign: { fixedPoint: String(r.answer?.value?.fixedPoint).trim() } }
    : undefined;
});

// Pin: its loop is entered only from the fixed-point steps, so its visits count its tries.
export const Pin = observe(
  { watch: ["var:pinStatus", "var:baseSha", "var:diffCommand", "var:commitList", "var:fixedPoint", "state:visit"] },
  (d) => {
    const status = norm(d.get("var:pinStatus"));
    const problems: string[] = [];
    if (!PIN_STATUSES.includes(status)) problems.push(`pinStatus must be one of ${PIN_STATUSES.join(", ")}`);
    if (status === "ok") {
      if (!SHA.test(norm(d.get("var:baseSha")))) problems.push("baseSha must be the bare 40-character hex SHA git rev-parse prints");
      const cmd = String(d.get("var:diffCommand") ?? "");
      const fp = String(d.get("var:fixedPoint") ?? "");
      if (!cmd.includes(`${fp}...HEAD`)) problems.push(`diffCommand must be git diff ${fp}...HEAD (three dots)`);
      if (!String(d.get("var:commitList") ?? "").trim()) problems.push("commitList must hold the git log <fixed-point>..HEAD --oneline lines");
    }
    if (!problems.length)
      return status === "ok" ? "pinned" : status === "badRef" ? "badRef" : "emptyDiff";
    const reason = `Check: ${problems.join("; ")}.`;
    return (d.get("state:visit") as number) >= 3 ? { event: "checkFailed", facts: { reason } } : { event: "retry", facts: { reason } };
  },
);

export const TrackerGiven = observe({ watch: ["var:tracker"] }, (d) => {
  const t = d.get("var:tracker") as string | undefined;
  return t?.trim()
    ? { event: "given", assign: { trackerStatus: "given", specTries: 0 } }
    : { event: "missing", assign: { specTries: 0 } };
});

export const AskTracker = observe({ watch: ["form:tracker"] }, (d) => {
  const r = d.get("form:tracker") as Request | undefined;
  if (r?.status === "declined") return { event: "declined", assign: { trackerStatus: "declined", specTries: 0 } };
  return r?.status === "answered"
    ? { event: "given", assign: { tracker: String(r.answer?.value?.tracker).trim(), trackerStatus: "answered", specTries: 0 } }
    : undefined;
});

// FindSpec: re-entered by the user's answers, so its failed checks are counted in specTries.
export const FindSpec = observe(
  { watch: ["var:specKind", "var:specRef", "file:/spec.md", "var:tracker", "var:specHint", "var:specTries"] },
  (d) => {
    const kind = norm(d.get("var:specKind"));
    const problems: string[] = [];
    if (!SPEC_KINDS.includes(kind)) problems.push(`specKind must be one of ${SPEC_KINDS.join(", ")}`);
    if (kind !== "none" && SPEC_KINDS.includes(kind)) {
      if (!String(d.get("file:/spec.md") ?? "").trim()) problems.push("spec.md must hold the spec's contents");
      if (!String(d.get("var:specRef") ?? "").trim()) problems.push("specRef must name where the spec came from");
      if (kind === "issue" && !String(d.get("var:tracker") ?? "").trim())
        problems.push("no tracker doc was given, so no issue can be fetched: look in the other places");
    }
    const tries = Number(d.get("var:specTries") ?? 0);
    if (problems.length) {
      const reason = `Check: ${problems.join("; ")}.`;
      return tries + 1 >= 3
        ? { event: "checkFailed", facts: { reason }, assign: { specTries: tries + 1 } }
        : { event: "retry", facts: { reason }, assign: { specTries: tries + 1 } };
    }
    if (kind !== "none") return "found";
    const hint = String(d.get("var:specHint") ?? "").trim();
    return { event: "notFound", facts: { reason: hint ? `No spec was found at ${hint}.` : "No spec was found." } };
  },
);

export const AskSpec = observe({ watch: ["form:spec"] }, (d) => {
  const r = d.get("form:spec") as Request | undefined;
  if (r?.status === "declined") return { event: "declined", assign: { specStatus: "declined", note: "" } };
  if (r?.status !== "answered") return undefined;
  const v = r.answer?.value ?? {};
  const path = String(v.specPath ?? "").trim();
  if (v.noSpec === true) return { event: "noSpec", assign: { specStatus: "none", note: "" } };
  if (path) return { event: "pathGiven", assign: { specHint: path, note: "", specTries: 0 } };
  return { event: "unusable", assign: { note: "The answer named neither a path nor 'There is no spec'." } };
});

// FindStandards: entered once per run, so its visits count its tries.
export const FindStandards = observe({ watch: ["var:standardsFiles", "var:requiredPresent", "state:visit"] }, (d) => {
  const list = asList(d.get("var:standardsFiles"));
  const present = parse(d.get("var:requiredPresent")) as Record<string, unknown> | undefined;
  const problems: string[] = [];
  if (!present || typeof present !== "object") problems.push(`requiredPresent must be an object with the keys ${REQUIRED.join(" and ")}`);
  else
    for (const name of REQUIRED) {
      const at = String(present[name] ?? "").trim().replace(/^\.\//, "");
      if (at && !list.includes(at)) problems.push(`${at} exists but is not on standardsFiles`);
    }
  if (!problems.length) return { event: "listed", assign: { standardsList: list.join("\n") } };
  const reason = `Check: ${problems.join("; ")}.`;
  return (d.get("state:visit") as number) >= 3 ? { event: "checkFailed", facts: { reason } } : { event: "retry", facts: { reason } };
});

// The join: both sub-agents spawned this round have ended (a failed one arrives as childFailed first).
export const Review = observe({ watch: ["job:*", "var:pending"] }, (d) => {
  const keys = (d.get("var:pending") as string[] | undefined) ?? [];
  const jobs = keys.map((k) => d.get(`job:${k}`) as Job | undefined);
  if (!keys.length || !jobs.every((j) => j?.status === "done")) return undefined;
  const bad = keys.filter((_, i) => jobs[i]?.outcome?.event === "checkFailed");
  return bad.length ? { event: "checkFailed", assign: { failedAxis: bad.join(",") } } : "reviewed";
});

export const Aggregate = observe({ watch: ["var:aggregated"] }, (d) => (d.get("var:aggregated") ? "reported" : undefined));
