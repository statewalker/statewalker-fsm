// Lane's triggers. One issue at a time (position), the shared Gate for issue PRs and the version PR
// (kind), results per issue kept in `results` and added only when the issue merges or is parked.
import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };
type Issue = { ref: string; title?: string; kind?: string; risk?: string };
type Current = { kind: string; ref: string; pr: string; headSha: string; risk?: string };
type Finding = { id: string; class?: string; failOpen?: boolean | string; productionPath?: boolean | string };
type Judged = { id: string; severity?: string; reason?: string; fix?: boolean | string; row?: string; gateLine?: string };

const parse = (v: unknown) => (typeof v === "string" && /^[\[{]/.test(v.trim()) ? JSON.parse(v) : v);
const id = (v: unknown) => String(v ?? "").replace(/["'`\s]/g, "");
const yes = (v: unknown) => v === true || v === "true";
const RANK: Record<string, number> = { low: 1, medium: 2, high: 3, critical: 4 };

export const Pick = observe({ watch: ["var:position", "var:issues", "var:results"] }, (d) => {
  const issues = (d.get("var:issues") as Issue[] | undefined) ?? [];
  const pos = (d.get("var:position") as number | undefined) ?? 0;
  const results = (d.get("var:results") as Record<string, { status: string }> | undefined) ?? {};
  if (pos < issues.length) return { event: "next", assign: { issue: issues[pos], kind: "issue", position: pos } };
  return Object.values(results).some((r) => r.status === "merged")
    ? { event: "release", assign: { kind: "release" } }
    : { event: "noRelease", assign: { kind: "release" } };
});

const fresh = { pass: 0, judgeTries: 0, lastReviewedSha: "", earlierFindings: [], fixedFindings: [] };

export const Fix = observe({ watch: ["var:ref", "var:pr", "var:headSha", "var:ci", "var:filed", "var:issue", "var:branch"] }, (d) => {
  const issue = d.get("var:issue") as Issue | undefined;
  const ci = id(d.get("var:ci"));
  if (!issue || !ci) return undefined;
  if (id(d.get("var:ref")) !== id(issue.ref)) return { event: "failed", facts: { reason: `${d.get("var:ref")} was handed back instead of ${issue.ref}` } };
  const current: Current = { kind: "issue", ref: issue.ref, pr: id(d.get("var:pr")).replace(/^#/, ""), headSha: id(d.get("var:headSha")), risk: issue.risk };
  const filed = (parse(d.get("var:filed")) as string[] | undefined) ?? [];
  if (ci === "green") return { event: "handedBack", assign: { ...fresh, current, issueFiled: filed, prBranch: d.get("var:branch") } };
  return { event: "ciRed", assign: { current, issueFiled: filed, prBranch: d.get("var:branch"), parkReason: `CI on head ${current.headSha} of PR #${current.pr} stays red after re-running the failed jobs` } };
});

export const VersionPr = observe({ watch: ["var:vpr", "var:vheadSha", "var:vci", "var:packages", "var:repo"] }, (d) => {
  const ci = id(d.get("var:vci"));
  const packages = parse(d.get("var:packages")) as { name: string; version: string; isNew?: boolean }[] | undefined;
  if (!ci || !Array.isArray(packages)) return undefined;
  const current: Current = { kind: "release", ref: `release:${d.get("var:repo")}`, pr: id(d.get("var:vpr")).replace(/^#/, ""), headSha: id(d.get("var:vheadSha")), risk: "the release path (class e)" };
  if (!packages.length) return { event: "failed", facts: { reason: "the version PR lists no package" } };
  if (ci === "green") return { event: "versionHandedBack", assign: { ...fresh, current, versionPackages: packages } };
  return { event: "versionCiRed", assign: { current, versionPackages: packages, parkReason: `CI on the version PR #${current.pr} stays red` } };
});

export const Review = observe(
  { watch: ["var:findings", "var:reviewedSha", "var:rfiled", "file:/review.md", "var:current", "var:pass", "var:earlierFindings", "var:issueFiled"] },
  (d) => {
    const current = d.get("var:current") as Current | undefined;
    const findings = parse(d.get("var:findings")) as Finding[] | undefined;
    if (!current || !Array.isArray(findings) || !d.get("file:/review.md")) return undefined;
    if (id(d.get("var:reviewedSha")) !== id(current.headSha))
      return { event: "failed", facts: { reason: `the review covers ${d.get("var:reviewedSha")}, not the head ${current.headSha}` } };
    const earlier = (d.get("var:earlierFindings") as unknown[] | undefined) ?? [];
    const filed = [...((d.get("var:issueFiled") as string[] | undefined) ?? []), ...((parse(d.get("var:rfiled")) as string[] | undefined) ?? [])];
    return { event: "reviewed", assign: { pass: ((d.get("var:pass") as number | undefined) ?? 0) + 1, lastReviewedSha: current.headSha,
      earlierFindings: [...earlier, { sha: current.headSha, findings }], issueFiled: filed, reviewFindings: findings } };
  },
);

// Problems with a judgment, by the rubric (an array of texts; empty: the judgment holds).
function rubric(findings: Finding[], judged: Judged[], decision: string): string[] {
  const problems: string[] = [];
  for (const f of findings) {
    const j = judged.find((x) => id(x.id) === id(f.id));
    if (!j || !RANK[String(j.severity)] || !String(j.reason ?? "").trim()) { problems.push(`finding ${f.id} has no judged severity and reason`); continue; }
    if (String(f.class).toLowerCase() === "d" && j.severity !== "critical")
      problems.push(`finding ${f.id} is class d (it newly grants authority): it is critical even when no data loss is shown`);
    if (yes(f.failOpen) && RANK[String(j.severity)] < RANK.high) problems.push(`finding ${f.id} fails open: it is at least high`);
  }
  for (const j of judged) if (yes(j.fix) && !String(j.gateLine ?? "").includes("<!-- gate:")) problems.push(`the fix for ${j.id} has no <!-- gate: ... --> line`);
  if (!["merge", "fixThenMerge", "reverify", "reproduce", "waitOnHuman"].includes(decision)) problems.push(`decision ${decision} is not one of merge, fixThenMerge, reverify, reproduce, waitOnHuman`);
  if ((decision === "merge" || decision === "fixThenMerge") && judged.some((j) => j.severity === "critical"))
    problems.push("a critical finding needs a re-verification after its fix, not a merge");
  if (decision === "merge" && judged.some((j) => yes(j.fix))) problems.push("a finding to fix needs fixThenMerge, not merge");
  return problems;
}

export const Judge = observe(
  { watch: ["var:decision", "var:judged", "file:/verdict.md", "var:reviewFindings", "var:pass", "var:judgeTries", "var:fixedFindings", "var:current"] },
  (d) => {
    const decision = id(d.get("var:decision"));
    const judged = parse(d.get("var:judged")) as Judged[] | undefined;
    const verdict = d.get("file:/verdict.md") as string | undefined;
    if (!decision || !Array.isArray(judged) || !verdict) return undefined;
    const findings = (d.get("var:reviewFindings") as Finding[] | undefined) ?? [];
    const pass = (d.get("var:pass") as number | undefined) ?? 1;
    const tries = ((d.get("var:judgeTries") as number | undefined) ?? 0) + 1;
    const problems = rubric(findings, judged, decision);
    if (problems.length && tries >= 3)
      return { event: "checkFailed", assign: { judgeTries: tries, parkReason: `the gate's judgment broke the rubric three times: ${problems.join("; ")}` } };
    if (problems.length) return { event: "misjudged", facts: { reason: problems.join("; ") }, assign: { judgeTries: tries } };
    const fixed = [...((d.get("var:fixedFindings") as Judged[] | undefined) ?? []), ...judged.filter((j) => yes(j.fix))];
    const base = { judgeTries: 0, gateDecision: decision, fixedFindings: fixed };
    if ((decision === "reverify" || decision === "reproduce") && pass >= 3)
      return { event: "waitOnHuman", assign: { ...base, gateDecision: "waitOnHuman", parkReason: `a critical finding is still open after three passes: ${judged.filter((j) => j.severity === "critical").map((j) => j.id).join(", ")}` } };
    if (decision === "waitOnHuman") return { event: "waitOnHuman", assign: { ...base, parkReason: verdict.split("\n").filter((l) => /waiting on human/i.test(l)).join(" ") || "the verdict leaves the PR to a human" } };
    if (decision === "reproduce") return { event: "reproduce", facts: { reason: "Reproduce the fix through the shipped dependencies (the production path), not by calling the handler directly" }, assign: base };
    if (decision === "reverify") return { event: "reverify", assign: base };
    if (decision === "fixThenMerge") return { event: "fixThenMerge", assign: base };
    return { event: "merge", assign: base };
  },
);

export const FixFindings = observe({ watch: ["var:fixHeadSha", "var:fixCi", "var:gateDecision", "var:current"] }, (d) => {
  const sha = id(d.get("var:fixHeadSha"));
  const ci = id(d.get("var:fixCi"));
  const current = d.get("var:current") as Current | undefined;
  if (!sha || !ci || !current) return undefined;
  if (sha === current.headSha) return { event: "failed", facts: { reason: "no fix was pushed: the head did not change" } };
  const next = { ...current, headSha: sha };
  if (ci !== "green") return { event: "fixCiRed", assign: { current: next, parkReason: `CI on the fix head ${sha} stays red` } };
  return d.get("var:gateDecision") === "reverify" ? { event: "fixedReverify", assign: { current: next } } : { event: "fixedMerge", assign: { current: next } };
});

export const Approved = observe({ watch: ["state:visit"] }, () => ({ event: "approved", assign: { gateResult: "approved" } }));
export const Blocked = observe({ watch: ["state:visit"] }, () => ({ event: "blocked", assign: { gateResult: "blocked" } }));

export const RouteApproved = observe({ watch: ["var:current", "var:versionPackages"] }, (d) => {
  const current = d.get("var:current") as Current | undefined;
  if (!current) return undefined;
  if (current.kind === "release")
    return { event: "releaseApproved", assign: { approvedKind: "release", versionResult: { status: "approved", pr: current.pr, headSha: current.headSha, packages: d.get("var:versionPackages") } } };
  return { event: "issueApproved", assign: { approvedKind: "issue" } };
});

export const MergeIssue = observe(
  { watch: ["var:mergedRef", "var:mergeSha", "file:/posted.md", "var:current", "var:position", "var:results", "var:fixedFindings", "var:issueFiled"] },
  (d) => {
    const current = d.get("var:current") as Current | undefined;
    const posted = d.get("file:/posted.md") as string | undefined;
    if (!current || !posted || !d.get("var:mergeSha")) return undefined;
    const fixed = (d.get("var:fixedFindings") as Judged[] | undefined) ?? [];
    const ok = id(d.get("var:mergedRef")) === id(current.ref) && /closed/i.test(posted) && fixed.every((f) => posted.includes(String(f.gateLine)));
    if (!ok) return { event: "failed", facts: { reason: `the merge of ${current.ref} is not shown: mergedRef ${d.get("var:mergedRef")}, record or close missing in posted.md` } };
    const results = (d.get("var:results") as Record<string, unknown> | undefined) ?? {};
    return { event: "merged", assign: { position: ((d.get("var:position") as number | undefined) ?? 0) + 1,
      results: { ...results, [current.ref]: { ref: current.ref, status: "merged", pr: current.pr, mergeSha: id(d.get("var:mergeSha")), fixed, filed: d.get("var:issueFiled") ?? [] } } } };
  },
);

export const Park = observe(
  { watch: ["var:parkedRef", "var:steps", "file:/posted.md", "var:current", "var:position", "var:issues", "var:results", "var:prBranch", "var:blockedBranches", "var:issueFiled"] },
  (d) => {
    const current = d.get("var:current") as Current | undefined;
    const posted = d.get("file:/posted.md") as string | undefined;
    if (!current || !posted || !d.get("var:steps")) return undefined;
    if (id(d.get("var:parkedRef")) !== id(current.ref) || !/Waiting on human/.test(posted))
      return { event: "failed", facts: { reason: `no Waiting on human comment for ${current.ref}` } };
    const steps = String(d.get("var:steps"));
    if (current.kind === "release") return { event: "parkedRelease", assign: { versionResult: { status: "blocked", pr: current.pr, steps } } };
    const results = (d.get("var:results") as Record<string, unknown> | undefined) ?? {};
    const position = ((d.get("var:position") as number | undefined) ?? 0) + 1;
    const blocked = [...((d.get("var:blockedBranches") as string[] | undefined) ?? []), String(d.get("var:prBranch"))];
    const assign = { position, blockedBranches: blocked, note: "",
      results: { ...results, [current.ref]: { ref: current.ref, status: "waiting", pr: current.pr, steps, filed: d.get("var:issueFiled") ?? [] } } };
    const issues = (d.get("var:issues") as unknown[] | undefined) ?? [];
    return position < issues.length ? { event: "parkedMore", assign } : { event: "parkedLast", assign };
  },
);

export const AskBranch = observe({ watch: ["form:branch", "var:blockedBranches"] }, (d) => {
  const r = d.get("form:branch") as Request | undefined;
  if (r?.status === "declined") return { event: "declined", assign: { stopped: true, note: "" } };
  if (r?.status !== "answered") return undefined;
  const name = String(r.answer?.value?.branch ?? "").trim();
  const blocked = (d.get("var:blockedBranches") as string[] | undefined) ?? [];
  if (!name || blocked.includes(name))
    return { event: "sameBranch", assign: { note: `"${name}" holds a pull request left open; give another branch name.` } };
  return { event: "newBranch", assign: { branch: name, note: "" } };
});

export const Report = observe({ watch: ["var:reported"] }, (d) => (d.get("var:reported") ? "reported" : undefined));
