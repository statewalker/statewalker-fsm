// Lane's triggers: the issue loop, the checks of the lane's, the reviewer's and the coordinator's agent
// outputs, the gate's route, and the lane's end.
import { observe } from "@statewalker/fsm.process/triggers";

const parse = (v: any) => (typeof v === "string" && "[{".includes(v.trim().charAt(0) || "-") ? JSON.parse(v) : v);
const norm = (s: any) => String(s ?? "").replace(/["'\s]/g, "");
const SHA = /^[0-9a-f]{40}$/;
const SEVERITIES = ["critical", "high", "medium", "low"];
const CLASSES = ["a", "b", "c", "d", "e", "none"];
const DECISIONS = ["merge", "reverify", "waitingOnHuman"];
const MAX = 3;
const filed = (d: any, name: string) => [...new Set([...(((d.get("var:filedList") as string[]) ?? [])), ...((parse(d.get(`var:${name}`)) ?? []) as string[]).map(norm)])];

export const Pick = observe({ watch: ["var:issues", "var:position"] }, (d) => {
  const issues = (d.get("var:issues") as any[] | undefined) ?? [];
  const position = (d.get("var:position") as number | undefined) ?? 0;
  return position < issues.length ? { event: "next", assign: { current: issues[position], position } } : "done";
});

export const Fix = observe({ watch: ["var:handback", "var:current", "var:laneFiled", "var:filedList"] }, (d) => {
  const h = parse(d.get("var:handback"));
  const cur = d.get("var:current") as any;
  if (h === undefined || !cur) return undefined;
  const problems: string[] = [];
  if (norm(h.issue) !== norm(cur.ref)) problems.push(`the handback names ${h.issue}, not ${cur.ref}`);
  if (norm(h.ci) !== "green") problems.push(`CI on ${h.headSha} is ${h.ci}`);
  if (!SHA.test(norm(h.headSha))) problems.push(`head SHA ${h.headSha} is not 40 hex characters`);
  if (!Number(String(h.pr).replace(/\D/g, ""))) problems.push("no pull request number");
  if (problems.length) return { event: "checkFailed", assign: { brokeReason: `Fix of ${cur.ref}: ${problems.join("; ")} (pull request ${h.pr ?? "none"} may be open)`, filedList: filed(d, "laneFiled") } };
  return { event: "handedBack", assign: {
    target: { repo: h.repo, pr: Number(String(h.pr).replace(/\D/g, "")), headSha: norm(h.headSha), issue: cur.ref },
    kind: "issue", pass: 1, reviewTries: 0, judgeTries: 0, history: [], review: undefined, verdict: undefined, filedList: filed(d, "laneFiled") } };
});

export const Review = observe({ watch: ["var:review", "var:target", "var:reviewTries", "var:history", "file:/review.md"] }, (d) => {
  const r = parse(d.get("var:review"));
  const t = d.get("var:target") as any;
  if (r === undefined || !t) return undefined;
  const tries = (d.get("var:reviewTries") as number) ?? 0;
  const problems: string[] = [];
  if (norm(r.reviewedSha) !== t.headSha) problems.push(`the review is on ${r.reviewedSha}, not on the head ${t.headSha}`);
  if (!Array.isArray(r.findings)) problems.push("findings must be a list");
  for (const f of Array.isArray(r.findings) ? r.findings : []) {
    if (!String(f.id ?? "").trim()) problems.push("a finding has no id");
    if (!CLASSES.includes(norm(f.class).toLowerCase())) problems.push(`finding ${f.id} has class ${f.class}, not one of a, b, c, d, e, none`);
  }
  if (!d.get("file:/review.md")) problems.push("review.md is missing");
  if (problems.length) {
    if (tries + 1 >= MAX) return { event: "checkFailed", assign: { reviewTries: tries + 1, brokeReason: `Review of ${t.repo}#${t.pr}: ${problems.join("; ")}` } };
    return { event: "badReview", facts: { reason: `Check: ${problems.join("; ")}.` }, assign: { reviewTries: tries + 1 } };
  }
  const history = (d.get("var:history") as any[]) ?? [];
  return { event: "reviewed", assign: { judgeTries: 0, history: [...history, { pass: history.length + 1, sha: t.headSha, findings: r.findings }] } };
});

export const Judge = observe({ watch: ["var:verdict", "var:review", "var:judgeTries", "var:target", "var:gateFiled", "var:filedList", "file:/verdict.md"] }, (d) => {
  const v = parse(d.get("var:verdict"));
  const r = parse(d.get("var:review"));
  if (v === undefined || !r) return undefined;
  const t = d.get("var:target") as any;
  const tries = (d.get("var:judgeTries") as number) ?? 0;
  const problems: string[] = [];
  const judged = Array.isArray(v.findings) ? v.findings : [];
  for (const f of r.findings ?? []) if (!judged.some((j: any) => norm(j.id) === norm(f.id))) problems.push(`finding ${f.id} is not judged`);
  for (const j of judged) {
    if (!SEVERITIES.includes(norm(j.severity).toLowerCase())) problems.push(`finding ${j.id} has severity ${j.severity}, not critical, high, medium or low`);
    if (!String(j.reason ?? "").trim()) problems.push(`finding ${j.id} has no reason`);
  }
  for (const x of Array.isArray(v.fixes) ? v.fixes : []) {
    if (!String(x.row ?? "").trim().startsWith("|")) problems.push(`the fix of ${x.finding} has no record row`);
    if (!/^<!-- gate: .+ -->$/.test(String(x.gateLine ?? "").trim())) problems.push(`the fix of ${x.finding} has no <!-- gate: ... --> line`);
  }
  const decision = norm(v.decision);
  const critical = judged.some((j: any) => norm(j.severity).toLowerCase() === "critical");
  if (!DECISIONS.includes(decision)) problems.push(`decision ${v.decision} is not merge, reverify or waitingOnHuman`);
  if (decision === "merge" && critical) problems.push("merge with a critical finding open");
  if (decision === "reverify" && !critical) problems.push("reverify without a critical finding");
  if (!d.get("file:/verdict.md")) problems.push("verdict.md is missing");
  if (problems.length) {
    if (tries + 1 >= MAX) return { event: "checkFailed", assign: { judgeTries: tries + 1, brokeReason: `Judge of ${t?.repo}#${t?.pr}: ${problems.join("; ")}` } };
    return { event: "badVerdict", facts: { reason: `Check: ${problems.join("; ")}.` }, assign: { judgeTries: tries + 1 } };
  }
  return { event: "judged", assign: { filedList: filed(d, "gateFiled") } };
});

export const Verdict = observe({ watch: ["var:verdict", "var:pass", "var:kind", "var:target"] }, (d) => {
  const v = parse(d.get("var:verdict"));
  const pass = (d.get("var:pass") as number) ?? 1;
  const kind = d.get("var:kind");
  const t = d.get("var:target") as any;
  if (!v) return undefined;
  const decision = norm(v.decision);
  if (decision === "merge") return kind === "release" ? "mergeRelease" : "mergeIssue";
  if (decision === "reverify" && pass < MAX) return "reverify";
  const reason = decision === "reverify" ? `a critical finding is still open after ${pass} passes` : "the judge decided Waiting on human";
  return { event: "hold", assign: { hold: { kind: "gate", pr: t.pr, reason, findings: v.findings } } };
});

export const FixCritical = observe({ watch: ["var:fixHandback", "var:target", "var:pass", "var:laneFiled", "var:filedList"] }, (d) => {
  const h = parse(d.get("var:fixHandback"));
  const t = d.get("var:target") as any;
  if (h === undefined || !t) return undefined;
  const sha = norm(h.headSha);
  if (sha === t.headSha || !SHA.test(sha) || norm(h.ci) !== "green")
    return { event: "checkFailed", assign: { brokeReason: `critical fix on ${t.repo}#${t.pr}: head ${h.headSha}, CI ${h.ci}`, filedList: filed(d, "laneFiled") } };
  return { event: "fixed", assign: { target: { ...t, baseSha: t.headSha, headSha: sha }, pass: ((d.get("var:pass") as number) ?? 1) + 1,
    reviewTries: 0, review: undefined, verdict: undefined, filedList: filed(d, "laneFiled") } };
});

export const Merge = observe({ watch: ["var:merged", "var:current", "var:position", "var:verdict", "var:mergedList", "var:target", "var:laneFiled", "var:filedList"] }, (d) => {
  const m = parse(d.get("var:merged"));
  const cur = d.get("var:current") as any;
  if (m === undefined || !cur) return undefined;
  const t = d.get("var:target") as any;
  if (norm(m.issue) !== norm(cur.ref) || m.recordPosted !== true || m.closed !== true || !SHA.test(norm(m.mergedSha)))
    return { event: "checkFailed", assign: { brokeReason: `merge of ${t.repo}#${t.pr} for ${m.issue}: record ${m.recordPosted}, closed ${m.closed}, merge ${m.mergedSha}`, filedList: filed(d, "laneFiled") } };
  const v = parse(d.get("var:verdict")) ?? {};
  const list = (d.get("var:mergedList") as any[]) ?? [];
  return { event: "merged", assign: { position: ((d.get("var:position") as number) ?? 0) + 1, filedList: filed(d, "laneFiled"),
    mergedList: [...list, { issue: cur.ref, pr: t.pr, sha: norm(m.mergedSha), fixed: v.fixes ?? [] }] } };
});

export const ReleasePr = observe({ watch: ["var:releasePr", "var:repo"] }, (d) => {
  const r = parse(d.get("var:releasePr"));
  if (r === undefined) return undefined;
  const pkgs = Array.isArray(r.packages) ? r.packages : [];
  const pr = Number(String(r.pr).replace(/\D/g, ""));
  if (!pr || !SHA.test(norm(r.headSha)) || norm(r.ci) !== "green" || !pkgs.length)
    return { event: "checkFailed", assign: { brokeReason: `version pull request: pr ${r.pr}, head ${r.headSha}, CI ${r.ci}, ${pkgs.length} packages` } };
  return { event: "opened", assign: { kind: "release", target: { repo: d.get("var:repo") ?? "", pr, headSha: norm(r.headSha), issue: "release" },
    pass: 1, reviewTries: 0, judgeTries: 0, history: [], review: undefined, verdict: undefined } };
});

export const NewPackage = observe({ watch: ["var:releasePr"] }, (d) => {
  const r = parse(d.get("var:releasePr"));
  const fresh = (r?.packages ?? []).filter((p: any) => p.firstPublish === true || p.firstPublish === "true").map((p: any) => p.name);
  return fresh.length ? { event: "brandNew", assign: { hold: { kind: "firstPublish", pr: Number(String(r.pr).replace(/\D/g, "")), packages: fresh } } } : "existing";
});

export const Publish = observe({ watch: ["var:publish", "var:releasePr"] }, (d) => {
  const p = parse(d.get("var:publish"));
  if (p === undefined) return undefined;
  const r = parse(d.get("var:releasePr"));
  const versions = Array.isArray(p.versions) ? p.versions : [];
  if (p.merged !== true || p.recordPosted !== true || !versions.length)
    return { event: "checkFailed", assign: { brokeReason: `publish: merged ${p.merged}, record ${p.recordPosted}, ${versions.length} versions checked` } };
  const missing = versions.filter((v: any) => v.served !== true);
  const release = { pr: Number(String(r?.pr).replace(/\D/g, "")), versions: versions.map((v: any) => ({ name: v.name, version: v.version })) };
  if (!missing.length) return { event: "published", assign: { laneEnd: "done", release: { ...release, status: "published" } } };
  if (missing.every((v: any) => Number(v.status) === 404))
    return { event: "notTrusted", assign: { hold: { kind: "trust", pr: release.pr, packages: missing.map((v: any) => v.name) }, release: { ...release, status: "waiting" } } };
  return { event: "checkFailed", assign: { brokeReason: `publish: ${missing.map((v: any) => `${v.name} ${v.status}`).join(", ")} not served` } };
});

export const Hold = observe({ watch: ["var:held", "var:waitingLine", "var:hold", "var:kind", "var:release", "var:releasePr"] }, (d) => {
  const h = parse(d.get("var:held"));
  const line = String(d.get("var:waitingLine") ?? "").trim();
  const hold = d.get("var:hold") as any;
  if (h === undefined || !line || !hold) return undefined;
  const problems: string[] = [];
  if (!line.startsWith("Waiting on human:")) problems.push("the line does not start with 'Waiting on human:'");
  if (hold.kind !== "trust" && h.prOpen !== true) problems.push("the pull request is not left open");
  if (hold.kind === "firstPublish") for (const p of hold.packages ?? []) if (!line.includes(`first publish of ${p}`)) problems.push(`the line does not name the first publish of ${p}`);
  if (hold.kind === "trust" && !(String(h.comment ?? "").includes("npm trust github") && /re-run the failed publish job/i.test(String(h.comment ?? ""))))
    problems.push("the comment lacks the npm trust github commands or 're-run the failed publish job'");
  if (problems.length) return { event: "checkFailed", assign: { brokeReason: `hold (${hold.kind}): ${problems.join("; ")}` } };
  const issueHold = hold.kind === "gate" && d.get("var:kind") === "issue";
  const r = parse(d.get("var:releasePr"));
  const release = hold.kind === "trust" ? d.get("var:release")
    : hold.kind === "gate" && !issueHold || hold.kind === "firstPublish" ? { pr: hold.pr, status: "waiting", versions: (r?.packages ?? []).map((p: any) => ({ name: p.name, version: p.version })) } : undefined;
  return { event: "held", assign: { laneEnd: issueHold ? "blocked" : "done", waitingLines: [line], ...(release ? { release } : {}) } };
});

export const Wrap = observe({ watch: ["var:result"] }, (d) => {
  const r = d.get("var:result") as any;
  if (!r) return undefined;
  return r.status === "done" ? "laneDone" : r.status === "blocked" ? "blocked" : "broke";
});
