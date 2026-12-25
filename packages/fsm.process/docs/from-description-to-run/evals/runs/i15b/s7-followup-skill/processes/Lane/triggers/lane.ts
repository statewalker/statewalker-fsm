import { observe } from "@statewalker/fsm.process/triggers";
import { firstLine, isSha, norm, parsed, plain, SEVERITIES, subject, type Finding, type Issue, type Judged } from "../lib/lane.ts";

const DECISIONS = ["merge", "reverify", "waitingOnHuman"];

/** A check that may be retried: back with the reason, the third failure ends the loop. */
function retry(problems: string[], tries: number, again: string, counter: string, state: string) {
  if (tries + 1 >= 3) return { event: "checkFailed", assign: { [counter]: 0, stoppedAt: state } };
  return { event: again, facts: { reason: `Check: ${problems.join("; ")}` }, assign: { [counter]: tries + 1 } };
}

export const Prepare = observe({ watch: ["file:/repo-notes.md", "var:repo", "var:prepareTries"] }, (d) => {
  const notes = plain(d.get("file:/repo-notes.md"));
  const repo = String(d.get("var:repo"));
  const p: string[] = [];
  if (!norm(firstLine(notes)).startsWith(norm(`Repository: ${repo}`))) p.push(`repo-notes.md does not start "Repository: ${repo}"`);
  if (!/^## Deferred bugs\s*$/m.test(notes)) p.push("repo-notes.md has no ## Deferred bugs heading");
  if (!/^## Release\s*$/m.test(notes)) p.push("repo-notes.md has no ## Release heading");
  if (p.length) return retry(p, (d.get("var:prepareTries") as number | undefined) ?? 0, "reprepare", "prepareTries", "Prepare");
  return { event: "prepared", assign: { prepareTries: 0, position: 0, rows: [] } };
});

export const Pick = observe({ watch: ["var:issues", "var:position"] }, (d) => {
  const issues = (parsed(d.get("var:issues")) as Issue[] | undefined) ?? [];
  const position = d.get("var:position") as number | undefined;
  if (position === undefined) return undefined;
  return position < issues.length
    ? { event: "nextIssue", assign: { current: issues[position], passes: 0, gateFixes: [] } }
    : { event: "issuesDone", assign: { passes: 0, gateFixes: [] } };
});

const CLEAR = { findings: undefined, judged: undefined, decision: undefined };

export const Work = observe({ watch: ["var:handback", "var:current", "var:reviewedSha"] }, (d) => {
  const h = parsed(d.get("var:handback")) as any;
  if (!h) return undefined;
  const current = d.get("var:current") as Issue;
  const p: string[] = [];
  if (norm(h.issue) !== norm(current.ref)) p.push(`handback names ${h.issue}, not ${current.ref}`);
  if (!String(h.pr ?? "").trim()) p.push("handback names no pull request");
  if (!isSha(h.headSha)) p.push("headSha is not a 40-character hex SHA");
  if (norm(h.ci) !== "green") p.push(`CI on the head is ${h.ci}, not green`);
  if (norm(h.headSha) === norm(d.get("var:reviewedSha"))) p.push("the head is the one already reviewed: no fix pushed");
  if (p.length) return { event: "failed", facts: { reason: `Check: ${p.join("; ")}` } };
  return { event: "handedBack", assign: { kind: "issue", ...CLEAR } };
});

export const Review = observe(
  { watch: ["file:/review.md", "var:findings", "var:reviewedSha", "var:kind", "var:repo", "var:current", "var:handback", "var:versionHandback", "var:reviewTries"] },
  (d) => {
    const review = plain(d.get("file:/review.md"));
    const findings = parsed(d.get("var:findings"));
    const s = subject(d.get("var:kind"), d.get("var:repo"), d.get("var:current") as Issue, d.get("var:handback"), d.get("var:versionHandback"));
    const p: string[] = [];
    if (!Array.isArray(findings)) p.push("findings is not a list");
    else {
      const ids = new Set<string>();
      for (const f of findings as Finding[]) {
        if (!String(f.id ?? "").trim() || ids.has(f.id)) p.push(`finding id ${f.id} is missing or repeated`);
        ids.add(f.id);
        if (!SEVERITIES.includes(f.severity)) p.push(`${f.id}: severity ${f.severity} is not one of ${SEVERITIES.join(", ")}`);
        if (f.scope !== "in" && f.scope !== "out") p.push(`${f.id}: scope is not in or out`);
        if (!review.includes(`[${f.id}]`)) p.push(`review.md has no line for [${f.id}]`);
      }
    }
    if (norm(d.get("var:reviewedSha")) !== norm(s.head)) p.push(`reviewedSha is not the head ${s.head}`);
    if (norm(firstLine(review)) !== norm(`Review: ${s.ref} @ ${s.head}`)) p.push(`review.md does not start "Review: ${s.ref} @ ${s.head}"`);
    if (p.length) return retry(p, (d.get("var:reviewTries") as number | undefined) ?? 0, "rereview", "reviewTries", "Review");
    return { event: "reviewed", assign: { reviewTries: 0 } };
  },
);

export const Judge = observe(
  { watch: ["file:/verdict.md", "var:decision", "var:judged", "var:findings", "var:passes", "var:gateFixes", "var:kind", "var:repo", "var:current", "var:handback", "var:versionHandback", "var:judgeTries"] },
  (d) => {
    const verdict = plain(d.get("file:/verdict.md"));
    const decision = String(d.get("var:decision") ?? "").trim();
    const judged = parsed(d.get("var:judged"));
    const findings = (parsed(d.get("var:findings")) as Finding[] | undefined) ?? [];
    const s = subject(d.get("var:kind"), d.get("var:repo"), d.get("var:current") as Issue, d.get("var:handback"), d.get("var:versionHandback"));
    const p: string[] = [];
    if (!DECISIONS.includes(decision)) p.push(`decision ${decision || "(none)"} is not one of ${DECISIONS.join(", ")}`);
    if (!Array.isArray(judged)) p.push("judged is not a list");
    const list = (Array.isArray(judged) ? judged : []) as Judged[];
    for (const f of findings) {
      const j = list.find((x) => x.id === f.id);
      if (!j) p.push(`finding ${f.id} is not judged`);
      else {
        if (!SEVERITIES.includes(j.severity)) p.push(`${f.id}: judged severity ${j.severity} is not one of ${SEVERITIES.join(", ")}`);
        if (!String(j.reason ?? "").trim()) p.push(`${f.id}: no reason`);
      }
      if (!verdict.includes(`[${f.id}]`)) p.push(`verdict.md has no line for [${f.id}]`);
    }
    const fixes = list.filter((j) => j.fix === true).length;
    const gates = (verdict.match(/<!-- gate:/g) ?? []).length;
    if (gates < fixes) p.push(`verdict.md has ${gates} gate lines for ${fixes} fixes`);
    const critical = list.some((j) => j.severity === "critical" && findings.find((f) => f.id === j.id)?.scope !== "out");
    if (decision === "merge" && critical) p.push("a critical finding is open: merge is not allowed");
    if (decision === "reverify" && !critical) p.push("reverify needs a critical finding");
    if (norm(firstLine(verdict)) !== norm(`Verdict: ${s.ref} @ ${s.head}`)) p.push(`verdict.md does not start "Verdict: ${s.ref} @ ${s.head}"`);
    if (!new RegExp(`^Decision: ${decision}\\s*$`, "m").test(verdict)) p.push(`verdict.md has no "Decision: ${decision}" line`);
    if (p.length) return retry(p, (d.get("var:judgeTries") as number | undefined) ?? 0, "rejudge", "judgeTries", "Judge");
    const passes = ((d.get("var:passes") as number | undefined) ?? 0) + 1;
    const gateFixes = [
      ...((d.get("var:gateFixes") as string[] | undefined) ?? []),
      ...list.filter((j) => j.fix === true).map((j) => `${j.id} ${j.severity}: ${findings.find((f) => f.id === j.id)?.summary ?? j.reason}`),
    ];
    if (decision === "reverify" && passes >= 3)
      return { event: "waitingOnHuman", assign: { judgeTries: 0, passes, gateFixes, holdReason: "A critical finding is still open after three gate passes." } };
    if (decision === "waitingOnHuman") return { event: "waitingOnHuman", assign: { judgeTries: 0, passes, gateFixes, holdReason: "The gate decided Waiting on human." } };
    return decision === "merge" ? { event: "merge", assign: { judgeTries: 0, passes, gateFixes } } : { event: "reverify", assign: { judgeTries: 0, passes, gateFixes } };
  },
);

export const AfterGate = observe({ watch: ["var:kind", "var:decision", "var:passes"] }, (d) => {
  const kind = d.get("var:kind"), decision = d.get("var:decision");
  const passes = (d.get("var:passes") as number | undefined) ?? 0;
  if (decision === "waitingOnHuman" || (decision === "reverify" && passes >= 3)) return { event: "hold", assign: { route: "hold" } };
  if (decision === "merge") return kind === "version" ? { event: "publishVersion", assign: { route: "publish" } } : { event: "landIssue", assign: { route: "land" } };
  if (decision === "reverify") return kind === "version" ? { event: "fixVersion", assign: { route: "fixVersion" } } : { event: "fixIssue", assign: { route: "fixIssue" } };
  return undefined;
});

export const Land = observe(
  { watch: ["var:landed", "var:current", "var:handback", "var:position", "var:rows", "var:gateFixes"] },
  (d) => {
    const l = parsed(d.get("var:landed")) as any;
    if (!l) return undefined;
    const current = d.get("var:current") as Issue, h = parsed(d.get("var:handback")) as any;
    const p: string[] = [];
    if (norm(l.issue) !== norm(current.ref)) p.push(`landed names ${l.issue}, not ${current.ref}`);
    if (norm(l.pr) !== norm(h?.pr)) p.push(`landed names pull request ${l.pr}, not ${h?.pr}`);
    if (!isSha(l.mergeSha)) p.push("mergeSha is not a 40-character hex SHA");
    if (l.recordPosted !== true) p.push("the gate record is not posted");
    if (l.closed !== true) p.push("the issue is not closed");
    const filed = parsed(l.filed);
    if (!Array.isArray(filed)) p.push("filed is not a list");
    if (p.length) return { event: "failed", facts: { reason: `Check: ${p.join("; ")}` } };
    const fixed = (d.get("var:gateFixes") as string[] | undefined) ?? [];
    const rows = [...((d.get("var:rows") as unknown[] | undefined) ?? []), { issue: current.ref, pr: String(l.pr), mergeSha: l.mergeSha, fixed, filed }];
    return { event: "merged", assign: { position: ((d.get("var:position") as number | undefined) ?? 0) + 1, rows } };
  },
);

export const VersionPr = observe({ watch: ["var:versionHandback", "var:reviewedSha"] }, (d) => {
  const h = parsed(d.get("var:versionHandback")) as any;
  if (!h) return undefined;
  const p: string[] = [];
  if (!String(h.pr ?? "").trim()) p.push("versionHandback names no pull request");
  if (!isSha(h.headSha)) p.push("headSha is not a 40-character hex SHA");
  if (norm(h.ci) !== "green") p.push(`CI on the head is ${h.ci}, not green`);
  const pk = parsed(h.packages);
  if (!pk || typeof pk !== "object" || !Object.keys(pk).length) p.push("packages names no package and version");
  if (norm(h.headSha) === norm(d.get("var:reviewedSha"))) p.push("the head is the one already reviewed: no fix pushed");
  if (p.length) return { event: "failed", facts: { reason: `Check: ${p.join("; ")}` } };
  return { event: "versionHandedBack", assign: { kind: "version", ...CLEAR } };
});

export const Publish = observe({ watch: ["var:release", "var:versionHandback"] }, (d) => {
  const r = parsed(d.get("var:release")) as any;
  if (!r) return undefined;
  const want = parsed((parsed(d.get("var:versionHandback")) as any)?.packages) ?? {};
  const steps = String(r.steps ?? "");
  if (!Array.isArray(parsed(r.filed))) return { event: "failed", facts: { reason: "Check: release.filed is not a list" } };
  if (r.status === "published") {
    const got = parsed(r.packages) ?? {};
    const bad = Object.keys(want).filter((k) => norm(got[k]) !== norm(want[k]));
    return bad.length ? { event: "failed", facts: { reason: `Check: npm does not serve ${bad.join(", ")} at the new version` } } : "published";
  }
  if (r.status === "firstPublish" && /first publish/i.test(steps)) return "firstPublishNeeded";
  if (r.status === "trustMissing" && /npm trust github/.test(steps) && /re-run the failed publish job/i.test(steps)) return "trustNeeded";
  return { event: "failed", facts: { reason: `Check: release status ${r.status} with steps that do not match it` } };
});

export const Hold = observe({ watch: ["var:held", "var:kind", "var:current", "var:repo"] }, (d) => {
  const h = parsed(d.get("var:held")) as any;
  if (!h) return undefined;
  const want = d.get("var:kind") === "version" ? `${d.get("var:repo")} release` : (d.get("var:current") as Issue).ref;
  const p: string[] = [];
  if (norm(h.ref) !== norm(want)) p.push(`held names ${h.ref}, not ${want}`);
  if (!String(h.steps ?? "").trim()) p.push("held gives no steps");
  if (!Array.isArray(parsed(h.filed))) p.push("filed is not a list");
  if (p.length) return { event: "failed", facts: { reason: `Check: ${p.join("; ")}` } };
  return "held";
});

export const Report = observe({ watch: ["var:result"] }, (d) => (d.get("var:result") ? "laneOver" : undefined));
