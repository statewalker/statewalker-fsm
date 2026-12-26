// Lane's triggers: one per leaf, named as the state. Outputs name their item (ticket, head), compared with the current one.
import { observe } from "@statewalker/fsm.process/triggers";

type Issue = { ref: string; number: number; title?: string; kind: string; buildsOn?: string[]; risk?: string };

const KIND_ISSUE = "issue";
const KIND_RELEASE = "release";
const SEVERITIES = ["critical", "high", "medium", "low"];
const CLASSES = ["a", "b", "c", "d", "e", "none"];
const DECISIONS = ["merge", "reverify", "reproduce", "waitingOnHuman"];
const GREEN = "green";
const HEX40 = /^[0-9a-f]{40}$/;

const parse = (v: unknown): any => (typeof v === "string" && "[{".includes(v.trim().charAt(0)) ? JSON.parse(v) : v);
const norm = (v: unknown) => String(v ?? "").replace(/["'\s]/g, "");
const list = (v: unknown): any[] => (Array.isArray(parse(v)) ? parse(v) : []);
const yes = (v: unknown) => v === true || String(v).toLowerCase() === "true";
const sha = (v: unknown) => norm(v).toLowerCase();
const uniq = (a: string[]) => [...new Set(a)];

// A bounded send-back: `limit` checks in all, the counter kept per checked state.
function bounded(problems: string[], tries: number, limit: number, counter: string, extra: Record<string, unknown> = {}) {
  const n = tries + 1;
  const reason = `Check: ${problems.join("; ")}.`;
  return n >= limit
    ? { event: "checkFailed", facts: { reason, ...extra }, assign: { stopReason: reason } }
    : { event: "revise", facts: { reason }, assign: { [counter]: n } };
}

// Per item, one after another: a new item resets the gate's state for it.
export const Pick = observe({ watch: ["var:issues", "var:position"] }, (d) => {
  const issues = (d.get("var:issues") as Issue[] | undefined) ?? [];
  const position = Number(d.get("var:position") ?? 0);
  if (position >= issues.length) return { event: "done", assign: { position, route: "release" } };
  const issue = issues[position];
  return {
    event: "next",
    assign: {
      position, issue, kind: KIND_ISSUE, route: "fix",
      subject: { kind: KIND_ISSUE, ref: issue.ref, risk: issue.risk ?? "" },
      passes: 0, gateRecords: [], gateVerdict: null, reviewedSha: "",
    },
  };
});

export const Fix = observe(
  { watch: ["var:handback", "var:issue", "var:repo", "var:gateVerdict", "var:reviewedSha", "var:fixTries", "var:filed"] },
  (d) => {
    const h = parse(d.get("var:handback")) ?? {};
    const issue = d.get("var:issue") as Issue;
    const verdict = d.get("var:gateVerdict") as any;
    const problems: string[] = [];
    if (norm(h.ticket) !== issue.ref) problems.push(`handback.ticket must be ${issue.ref}, not ${norm(h.ticket) || "empty"}`);
    if (norm(h.repo) !== d.get("var:repo")) problems.push(`handback.repo must be ${d.get("var:repo")}`);
    if (!(Number(String(h.pr).replace(/\D/g, "")) > 0)) problems.push("handback.pr must be the pull request's number");
    if (!HEX40.test(sha(h.headSha))) problems.push("handback.headSha must be a bare 40-character hex SHA");
    if (norm(h.ci).toLowerCase() !== GREEN) problems.push(`CI on the head is ${norm(h.ci) || "unknown"}, not green`);
    if (!HEX40.test(sha(h.testSha)) || sha(h.testSha) === sha(h.headSha)) problems.push("handback.testSha must name the failing-test commit made before the fix");
    if (verdict?.decision === "reverify" && sha(h.headSha) === sha(d.get("var:reviewedSha"))) problems.push("the head is unchanged since the reviewed commit: no fix was pushed");
    if (problems.length) return bounded(problems, Number(d.get("var:fixTries") ?? 0), 3, "fixTries");
    const filed = uniq([...((d.get("var:filed") as string[] | undefined) ?? []), ...list(h.filed).map(norm)]);
    return { event: "handedBack", assign: { pr: Number(String(h.pr).replace(/\D/g, "")), head: sha(h.headSha), filed, fixTries: 0 } };
  },
);

export const Review = observe(
  { watch: ["var:findings", "var:head", "var:passes", "var:reviewTries"] },
  (d) => {
    const f = parse(d.get("var:findings")) ?? {};
    const head = String(d.get("var:head"));
    const items: any[] = list(f.items);
    const problems: string[] = [];
    if (sha(f.head) !== head) problems.push(`findings.head must be the current head ${head}, not ${sha(f.head) || "empty"}`);
    if (!Array.isArray(parse(f.items))) problems.push("findings.items must be a list (empty when nothing breaks)");
    const ids = items.map((i) => norm(i.id));
    if (uniq(ids).length !== ids.length || ids.some((i) => !i)) problems.push("every finding needs its own id");
    for (const i of items) if (!String(i.title ?? "").trim() || !String(i.evidence ?? "").trim()) problems.push(`finding ${i.id} needs a title and its evidence`);
    if (problems.length) return bounded(problems, Number(d.get("var:reviewTries") ?? 0), 3, "reviewTries");
    return { event: "reviewed", assign: { reviewFindings: { head, items }, passes: Number(d.get("var:passes") ?? 0) + 1, reviewedSha: head, reviewTries: 0 } };
  },
);

function verdictProblems(v: any, findings: any[], head: string): string[] {
  const problems: string[] = [];
  if (sha(v.head) !== head) problems.push(`verdict.head must be the current head ${head}`);
  if (!DECISIONS.includes(String(v.decision))) problems.push(`verdict.decision must be one of ${DECISIONS.join(", ")}`);
  const judged: any[] = list(v.findings);
  for (const f of findings) {
    const j = judged.find((x) => norm(x.id) === norm(f.id));
    if (!j) { problems.push(`finding ${f.id} is not judged`); continue; }
    if (!SEVERITIES.includes(String(j.severity))) problems.push(`finding ${f.id}: severity must be one of ${SEVERITIES.join(", ")}`);
    if (!CLASSES.includes(String(j.class))) problems.push(`finding ${f.id}: class must be one of ${CLASSES.join(", ")}`);
    if (!String(j.reason ?? "").trim()) problems.push(`finding ${f.id} needs its reason`);
    if (yes(f.grantsAuthority) && j.class !== "d") problems.push(`finding ${f.id} newly grants authority: class d`);
    if (yes(f.failsOpen) && !["critical", "high"].includes(String(j.severity))) problems.push(`finding ${f.id} fails open: high at least`);
  }
  const critical = judged.some((j) => j.severity === "critical");
  const offPath = findings.some((f) => f.productionPath === false || String(f.productionPath) === "false");
  if (v.decision === "merge" && critical) problems.push("a critical finding is open: no merge");
  if (v.decision === "merge" && offPath) problems.push("a fix is shown only off the production path: ask the reviewer to reproduce it");
  for (const x of list(v.fixes)) {
    if (!String(x.row ?? "").trim().startsWith("|")) problems.push(`fix ${x.id} needs its exact record row`);
    if (!/^<!-- gate: .+ -->$/.test(String(x.gateLine ?? "").trim())) problems.push(`fix ${x.id} needs its <!-- gate: ... --> line`);
  }
  if (v.decision === "waitingOnHuman" && !String(v.waiting ?? "").trim()) problems.push("Waiting on human needs the human's exact steps");
  if (v.decision === "reproduce" && !String(v.question ?? "").trim()) problems.push("a reproduction needs its question");
  return problems;
}

export const Judge = observe(
  { watch: ["var:verdict", "var:reviewFindings", "var:head", "var:passes", "var:gateRecords", "var:judgeTries", "var:filed"] },
  (d) => {
    const v = parse(d.get("var:verdict")) ?? {};
    const head = String(d.get("var:head"));
    const findings: any[] = (d.get("var:reviewFindings") as any)?.items ?? [];
    const problems = verdictProblems(v, findings, head);
    if (problems.length) return bounded(problems, Number(d.get("var:judgeTries") ?? 0), 3, "judgeTries");
    const verdict = { ...v, head, findings: list(v.findings), fixes: list(v.fixes) };
    const assign = {
      gateVerdict: verdict, gateRecords: [...((d.get("var:gateRecords") as any[] | undefined) ?? []), verdict], judgeTries: 0,
      filed: uniq([...((d.get("var:filed") as string[] | undefined) ?? []), ...list(v.filed).map(norm)]),
    };
    const passes = Number(d.get("var:passes") ?? 0);
    if ((v.decision === "reverify" || v.decision === "reproduce") && passes >= 3)
      return { event: "passesSpent", assign: { ...assign, waitingReason: "a critical finding is still open after three passes of the gate" } };
    if (v.decision === "reproduce") return { event: "reproduce", facts: { reason: String(v.question) }, assign };
    if (v.decision === "reverify")
      return { event: "fix", facts: { reason: `Re-verify: fix ${verdict.findings.filter((j: any) => j.severity === "critical").map((j: any) => j.id).join(", ")}` }, assign };
    if (v.decision === "waitingOnHuman") return { event: "waitingOnHuman", assign: { ...assign, waitingReason: String(v.waiting) } };
    return { event: "merge", assign };
  },
);

export const MergeRoute = observe({ watch: ["var:kind"] }, (d) =>
  d.get("var:kind") === KIND_RELEASE ? { event: "release", assign: { route: "publish" } } : { event: "issue", assign: { route: "land" } },
);
export const FixRoute = observe({ watch: ["var:kind"] }, (d) =>
  d.get("var:kind") === KIND_RELEASE ? { event: "release", assign: { route: "versionPr" } } : { event: "issue", assign: { route: "fix" } },
);

export const Land = observe(
  { watch: ["var:landing", "var:issue", "var:gateVerdict", "var:position", "var:merged", "var:filed", "var:landTries"] },
  (d) => {
    const l = parse(d.get("var:landing")) ?? {};
    const issue = d.get("var:issue") as Issue;
    const verdict = d.get("var:gateVerdict") as any;
    const problems: string[] = [];
    if (norm(l.ticket) !== issue.ref) problems.push(`landing.ticket must be ${issue.ref}`);
    if (!HEX40.test(sha(l.mergedSha))) problems.push("landing.mergedSha must be the 40-character merge commit");
    if (!yes(l.closed)) problems.push(`${issue.ref} is not closed`);
    if (!yes(l.recordPosted)) problems.push("the gate record is not posted");
    const fixed = list(l.fixed).map(norm);
    const want = list(verdict?.fixes).map((x: any) => norm(x.id));
    const missing = want.filter((id) => !fixed.includes(id));
    if (missing.length) problems.push(`fixes not applied: ${missing.join(", ")}`);
    if (problems.length) return bounded(problems, Number(d.get("var:landTries") ?? 0), 2, "landTries", { landing: l });
    const merged = [
      ...((d.get("var:merged") as any[] | undefined) ?? []).filter((m) => m.ref !== issue.ref),
      { ref: issue.ref, pr: Number(String(l.pr).replace(/\D/g, "")), mergedSha: sha(l.mergedSha), fixed: list(verdict?.fixes), findings: list(verdict?.findings) },
    ];
    const filed = uniq([...((d.get("var:filed") as string[] | undefined) ?? []), ...list(l.filed).map(norm)]);
    return { event: "landed", assign: { merged, filed, position: Number(d.get("var:position") ?? 0) + 1, landTries: 0 } };
  },
);

export const Park = observe({ watch: ["var:parked", "var:subject", "var:waiting", "var:parkTries"] }, (d) => {
  const p = parse(d.get("var:parked")) ?? {};
  const subject = d.get("var:subject") as { ref: string };
  const problems: string[] = [];
  if (!String(p.comment ?? "").trim().startsWith("Waiting on human:")) problems.push("parked.comment must be the posted comment, starting 'Waiting on human:'");
  if (!norm(p.commentId)) problems.push("parked.commentId must name the posted comment");
  if (!norm(p.target)) problems.push(`parked.target must name where the comment is (${subject.ref})`);
  if (problems.length) return bounded(problems, Number(d.get("var:parkTries") ?? 0), 2, "parkTries", { parked: p });
  const waiting = [...((d.get("var:waiting") as any[] | undefined) ?? []), { target: norm(p.target), line: String(p.comment).trim().split("\n")[0] }];
  return { event: "parked", assign: { waiting, parkTries: 0 } };
});

// An order between children: wait for every lower layer's release fact (written on every exit of its lane).
export const AwaitLower = observe({ watch: ["shared:/released/*", "var:waitFor", "var:waiting", "var:repo"] }, (d) => {
  const waitFor = (d.get("var:waitFor") as { slug: string; round: number }[] | undefined) ?? [];
  const names = d.list("shared:/released").map((x: { name: string }) => x.name);
  const status = (w: { slug: string; round: number }) =>
    names.includes(`${w.slug}--r${w.round}--ok.json`) ? "ok" : names.includes(`${w.slug}--r${w.round}--failed.json`) ? "failed" : "pending";
  if (waitFor.some((w) => status(w) === "pending")) return undefined;
  const failed = waitFor.filter((w) => status(w) === "failed").map((w) => w.slug);
  const reset = { kind: KIND_RELEASE, passes: 0, gateRecords: [], gateVerdict: null, reviewedSha: "" };
  if (failed.length) {
    const line = `Waiting on human: release ${d.get("var:repo")} once ${failed.join(", ")} has released (lower layers release first)`;
    return { event: "lowerNotReleased", assign: { waiting: [...((d.get("var:waiting") as any[] | undefined) ?? []), { target: String(d.get("var:repo")), line }] } };
  }
  return { event: "lowerReleased", assign: { ...reset, subject: { kind: KIND_RELEASE, ref: `${d.get("var:repo")}#release`, risk: "the release path (class e) and the published API (class b)" } } };
});

export const VersionPr = observe(
  { watch: ["var:versionPr", "var:gateVerdict", "var:reviewedSha", "var:repo", "var:versionTries"] },
  (d) => {
    const v = parse(d.get("var:versionPr")) ?? {};
    const verdict = d.get("var:gateVerdict") as any;
    const problems: string[] = [];
    if (!/version packages/i.test(String(v.title ?? ""))) problems.push("versionPr.title must be the 'version packages' pull request's");
    if (!(Number(String(v.pr).replace(/\D/g, "")) > 0)) problems.push("versionPr.pr must be its number");
    if (!HEX40.test(sha(v.headSha))) problems.push("versionPr.headSha must be a bare 40-character hex SHA");
    if (norm(v.ci).toLowerCase() !== GREEN) problems.push(`CI on the version pull request is ${norm(v.ci) || "unknown"}, not green`);
    if (!list(v.packages).length) problems.push("versionPr.packages must list each package and its new version");
    if (verdict?.decision === "reverify" && sha(v.headSha) === sha(d.get("var:reviewedSha"))) problems.push("the head is unchanged since the reviewed commit: no fix was pushed");
    if (problems.length) return bounded(problems, Number(d.get("var:versionTries") ?? 0), 3, "versionTries");
    const pr = Number(String(v.pr).replace(/\D/g, ""));
    return { event: "handedBack", assign: { pr, head: sha(v.headSha), subject: { kind: KIND_RELEASE, ref: `${d.get("var:repo")}#${pr}`, risk: "the release path (class e) and the published API (class b)" }, versionTries: 0 } };
  },
);

export const Publish = observe({ watch: ["var:publication", "var:repo", "var:pr", "var:waiting", "var:publishTries"] }, (d) => {
  const p = parse(d.get("var:publication")) ?? {};
  const comment = String(p.comment ?? "");
  const problems: string[] = [];
  const target = `${d.get("var:repo")}#${d.get("var:pr")}`;
  const waiting = (d.get("var:waiting") as any[] | undefined) ?? [];
  const result = { status: String(p.status), versions: list(p.versions), job: p.job ?? "" };
  if (p.status === "released") {
    const versions = list(p.versions);
    if (!versions.length) problems.push("publication.versions must list each package's new version");
    for (const x of versions) if (!yes(x.npm)) problems.push(`npm view does not show ${x.name}@${x.version}`);
    if (!problems.length) return { event: "released", assign: { publishTries: 0, releaseResult: result } };
  } else if (p.status === "firstPublish") {
    if (!/^Waiting on human: first publish of \S+/m.test(comment) || !norm(p.commentId)) problems.push("the first-publish comment 'Waiting on human: first publish of <package>' is not recorded");
    if (!problems.length) return { event: "firstPublishNeeded", assign: { publishTries: 0, releaseResult: result, waiting: [...waiting, { target, line: comment.split("\n")[0] }] } };
  } else if (p.status === "trustMissing") {
    if (!/npm trust github/.test(comment) || !/re-run the failed publish job/i.test(comment) || !norm(p.commentId)) problems.push("the comment must hold the npm trust github commands and 're-run the failed publish job'");
    if (!problems.length) return { event: "trustMissing", assign: { publishTries: 0, releaseResult: result, waiting: [...waiting, { target, line: `Waiting on human: add the npm trusted publisher and re-run the failed publish job (${comment.split("\n").find((l) => /npm trust github/.test(l))?.trim() ?? "npm trust github"})` }] } };
  } else problems.push("publication.status must be released, firstPublish or trustMissing");
  return bounded(problems, Number(d.get("var:publishTries") ?? 0), 2, "publishTries", { publication: p });
});

export const Stopped = observe({ watch: ["var:subject", "var:stopReason"] }, (d) => {
  const s = d.get("var:subject") as { ref?: string } | undefined;
  return { event: "stopped", assign: { stopped: { ref: s?.ref ?? "", reason: String(d.get("var:stopReason") || "an agent step failed: it could not do its work") } } };
});

export const Report = observe({ watch: ["var:reported"] }, (d) => (d.get("var:reported") ? "reported" : undefined));
