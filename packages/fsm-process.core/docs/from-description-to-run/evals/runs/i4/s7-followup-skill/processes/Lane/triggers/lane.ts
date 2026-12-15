// Lane's triggers. Every state is visited once per issue, so each agent trigger fires only on the
// stamp this visit produced: the issue ref, the pull request and the gate pass.
import { observe } from "@statewalker/fsm-process.core/triggers";

type Request = { status: string; answer?: { action: string; value?: Record<string, any>; reason?: string } };
type Issue = { ref: string };
type Done = { ref: string; status: string; [k: string]: unknown };
const RELEASE = "release";
const VERSION = "version";
const ISSUE = "issue";
const MERGED = "merged";
const WAITING = "waiting";
const MAX_PASSES = 3;
const NO_PR = "";
const TO_RELEASE = "release";
const TO_MERGE = "merge";
const SAME_BRANCH = "That branch still has the open pull request; give another branch name.";

const handled = (done: Done[] | undefined) => new Set((done ?? []).map((x) => x.ref));
// `done` is an output of Merge and Hold, so a real agent may return it already holding this entry:
// replace any entry for the same ref instead of trusting the list.
const withEntry = (done: Done[] | undefined, entry: Done) => [...(done ?? []).filter((x) => x.ref !== entry.ref), entry];

export const NextIssue = observe({ watch: ["state:visit", "var:issues", "var:done"] }, (d) => {
  const issues = (d.get("var:issues") as Issue[] | undefined) ?? [];
  const seen = handled(d.get("var:done") as Done[] | undefined);
  const next = issues.find((i) => !seen.has(i.ref));
  return next
    ? { event: "next", assign: { current: next, prKind: ISSUE, passes: 0, currentPr: NO_PR } }
    : { event: "none", assign: { current: { ref: RELEASE }, prKind: VERSION, passes: 0, currentPr: NO_PR } };
});

export const Fix = observe({ watch: ["var:handback", "var:current"] }, (d) => {
  const h = d.get("var:handback") as { issue?: string; pr?: string } | undefined;
  const current = d.get("var:current") as Issue | undefined;
  return h?.pr && h.issue === current?.ref ? { event: "handedBack", assign: { currentPr: h.pr } } : undefined;
});

// The expected pass comes from ApplyFix's stamp (fix.pass), never from `passes`: `passes` is an
// output of Review, so the real agent may return it itself.
export const Review = observe({ watch: ["var:review", "var:currentPr", "var:fix"] }, (d) => {
  const r = d.get("var:review") as { pr?: string; pass?: number } | undefined;
  const pr = d.get("var:currentPr");
  const f = d.get("var:fix") as { pr?: string; pass?: number } | undefined;
  const expected = f && f.pr === pr && typeof f.pass === "number" ? f.pass + 1 : 1;
  return r && r.pr === pr && r.pass === expected ? { event: "reviewed", assign: { passes: r.pass } } : undefined;
});

export const Judge = observe({ watch: ["var:verdict", "var:currentPr", "var:passes"] }, (d) => {
  const v = d.get("var:verdict") as { pr?: string; pass?: number; decision?: string } | undefined;
  const passes = (d.get("var:passes") as number | undefined) ?? 0;
  if (!v || v.pr !== d.get("var:currentPr") || v.pass !== passes) return undefined;
  if (v.decision === "merge") return "clean";
  if (v.decision === "fixFirst") return "fixFirst";
  if (v.decision === "critical") return passes >= MAX_PASSES ? "hold" : "critical";
  return "hold";
});

export const ApplyFix = observe({ watch: ["var:fix", "var:verdict", "var:currentPr", "var:passes"] }, (d) => {
  const f = d.get("var:fix") as { pr?: string; pass?: number } | undefined;
  const v = d.get("var:verdict") as { decision?: string } | undefined;
  if (!f || f.pr !== d.get("var:currentPr") || f.pass !== d.get("var:passes")) return undefined;
  return v?.decision === "critical" ? "reverify" : "fixed";
});

export const Passed = observe({ watch: ["state:visit"] }, () => "passed");

export const AfterGate = observe({ watch: ["var:prKind"] }, (d) =>
  d.get("var:prKind") === VERSION ? { event: "versionPr", assign: { route: TO_RELEASE } } : { event: "issuePr", assign: { route: TO_MERGE } },
);

export const Merge = observe({ watch: ["var:merged", "var:current", "var:currentPr", "var:done"] }, (d) => {
  const m = d.get("var:merged") as { issue?: string; pr?: string } | undefined;
  const current = d.get("var:current") as Issue | undefined;
  if (!m || m.issue !== current?.ref || m.pr !== d.get("var:currentPr")) return undefined;
  const done = d.get("var:done") as Done[] | undefined;
  return { event: "merged", assign: { done: withEntry(done, { ref: m.issue, status: MERGED, pr: m.pr } as Done) } };
});

export const VersionPr = observe({ watch: ["var:handback"] }, (d) => {
  const h = d.get("var:handback") as { issue?: string; pr?: string } | undefined;
  return h?.pr && h.issue === RELEASE ? { event: "handedBack", assign: { currentPr: h.pr } } : undefined;
});

export const Release = observe({ watch: ["var:published", "var:currentPr"] }, (d) => {
  const p = d.get("var:published") as { pr?: string; status?: string } | undefined;
  if (!p || p.pr !== d.get("var:currentPr")) return undefined;
  if (p.status === "released") return "released";
  if (p.status === "firstPublish") return "firstPublish";
  if (p.status === "noTrust") return "noTrust";
  return undefined;
});

export const Hold = observe({ watch: ["var:held", "var:current", "var:done"] }, (d) => {
  const h = d.get("var:held") as { ref?: string; pr?: string; reason?: string; steps?: string } | undefined;
  const current = d.get("var:current") as Issue | undefined;
  const done = d.get("var:done") as Done[] | undefined;
  if (!h || h.ref !== current?.ref) return undefined;
  return { event: "posted", assign: { done: withEntry(done, { ref: h.ref, status: WAITING, pr: h.pr, reason: h.reason, steps: h.steps } as Done) } };
});

export const Remaining = observe({ watch: ["state:visit", "var:issues", "var:done", "var:prKind"] }, (d) => {
  const seen = handled(d.get("var:done") as Done[] | undefined);
  const left = ((d.get("var:issues") as Issue[] | undefined) ?? []).filter((i) => !seen.has(i.ref)).map((i) => i.ref);
  return d.get("var:prKind") !== VERSION && left.length ? { event: "more", assign: { left } } : { event: "none", assign: { left } };
});

export const AskBranch = observe({ watch: ["form:branch", "var:branch"] }, (d) => {
  const r = d.get("form:branch") as Request | undefined;
  if (r?.status === "declined") return "stopped";
  if (r?.status !== "answered") return undefined;
  const b = String(r.answer?.value?.branch ?? "").trim();
  if (!b || b === d.get("var:branch")) return { event: "unusable", facts: { reason: SAME_BRANCH } };
  return { event: "newBranch", assign: { branch: b } };
});

export const Report = observe({ watch: ["var:laneResult"] }, (d) => {
  const r = d.get("var:laneResult") as { released?: boolean } | undefined;
  if (!r) return undefined;
  return r.released ? "released" : "held";
});
