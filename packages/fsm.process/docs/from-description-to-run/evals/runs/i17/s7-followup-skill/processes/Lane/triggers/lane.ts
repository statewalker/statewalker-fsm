// Lane's triggers: one per leaf, named as the state.
import { observe } from "@statewalker/fsm.process/triggers";

type D = { get(k: string): unknown; list(k: string): { name: string }[] };
type Issue = { ref: string; number: number; title?: string; kind?: string; risk?: string };

const LIMIT = 3; // three failed checks end on checkFailed (the shared helper's bound)
const MAX_PASSES = 3; // "at most three passes"
const CLASSES = ["a", "b", "c", "d", "e", "none"];
const SEVERITIES = ["low", "medium", "high", "critical"];
const DECISIONS = ["merge", "reverify", "waitingOnHuman", "reproduce"];
const RELEASED = "released";
const FIRST = "firstPublish";
const TRUST = "trustMissing";
const ISSUE = "issue";
const VERSION = "version";
const SHA = /^[0-9a-f]{40}$/;

const parse = (v: unknown) => (typeof v === "string" && "[{".includes(v.trim().charAt(0)) ? JSON.parse(v) : v);
const norm = (v: unknown) => String(v ?? "").replace(/["'\s]/g, "");
const truthy = (v: unknown) => v === true || String(v) === "true";
const rank = (s: string) => SEVERITIES.indexOf(s);

// The shared bounded check: problems → revise with a reason, the third failure → checkFailed (stopReason names it).
function bounded(d: D, counter: string, stage: string, problems: string[]) {
  const tries = Number(d.get(`var:${counter}`) ?? 0) + 1;
  const reason = `Check: ${problems.join("; ")}.`;
  if (tries >= LIMIT) return { event: "checkFailed", facts: { reason }, assign: { stopReason: `${stage}: ${reason}` } };
  return { event: "revise", facts: { reason }, assign: { [counter]: tries } };
}
// The effect states' check: one re-read, then checkFailed naming what the system holds.
function reread(d: D, counter: string, stage: string, problems: string[], record: unknown) {
  const tries = Number(d.get(`var:${counter}`) ?? 0) + 1;
  const reason = `Check: ${problems.join("; ")}. Re-read the system and correct the record only; do not act again.`;
  if (tries >= 2) return { event: "checkFailed", facts: { reason, holds: record }, assign: { stopReason: `${stage}: ${problems.join("; ")}; the system holds ${JSON.stringify(record)}` } };
  return { event: "reread", facts: { reason }, assign: { [counter]: tries } };
}

export const Pick = observe({ watch: ["var:issues", "var:position"] }, (d) => {
  const issues = (d.get("var:issues") as Issue[]) ?? [];
  const position = Number(d.get("var:position") ?? 0);
  if (position < issues.length) {
    const current = issues[position];
    return { event: "next", assign: { current, position, passes: 1, kind: ISSUE, stage: `Fix ${current.ref}`, route: "fix" } };
  }
  return { event: "done", assign: { position, passes: 1, kind: VERSION, stage: "VersionPr", route: "release" } };
});

// A handback: repository, pull request, head SHA, ticket, CI green; after a verdict, a new head.
function handbackProblems(h: Record<string, any>, repo: string, ticket: string, last: string | undefined, revisit: boolean): string[] {
  const out: string[] = [];
  if (norm(h.repo) !== repo) out.push(`handback.repo must be ${repo}`);
  if (!(Number(norm(h.pr).replace(/^#/, "")) > 0)) out.push("handback.pr must be the pull request's number");
  const sha = norm(h.headSha).toLowerCase();
  if (!SHA.test(sha)) out.push("handback.headSha must be a bare 40-character hex SHA");
  if (norm(h.ticket) !== ticket) out.push(`handback.ticket must be ${ticket}`);
  if (norm(h.ci).toLowerCase() !== "green") out.push(`CI on ${sha.slice(0, 7) || "the head"} is ${norm(h.ci) || "unknown"}, not green: hand back only on green CI`);
  if (revisit && last && sha === last) out.push(`the head ${sha.slice(0, 7)} is the one already reviewed: push the verdict's fixes first`);
  return out;
}
// Sending new work to the reviewer clears the reviewer's and judge's outputs, so a silent reviewer fails rather than repeats.
const CLEAR = { findings: undefined, reviewedSha: undefined, judged: undefined, decision: undefined, fixes: undefined, humanSteps: undefined };

export const Fix = observe({ watch: ["var:handback", "var:filed", "var:current", "var:repo", "var:lastReviewedSha", "var:passes", "var:fixTries", "var:filedAll"] }, (d) => {
  const h = (parse(d.get("var:handback")) ?? {}) as Record<string, any>;
  const current = d.get("var:current") as Issue;
  const last = d.get("var:lastReviewedSha") as string | undefined;
  const revisit = Number(d.get("var:passes") ?? 1) > 1;
  const problems = handbackProblems(h, String(d.get("var:repo")), current.ref, last, revisit);
  if (problems.length) return bounded(d, "fixTries", `Fix ${current.ref}`, problems);
  const filed = (parse(d.get("var:filed")) as string[] | undefined) ?? [];
  const filedAll = [...new Set([...((d.get("var:filedAll") as string[]) ?? []), ...filed])];
  return {
    event: "handedBack",
    assign: { ...CLEAR, pr: Number(norm(h.pr).replace(/^#/, "")), head: norm(h.headSha).toLowerCase(), fixTries: 0, filedAll, stage: `Gate ${current.ref}` },
  };
});

export const VersionPr = observe({ watch: ["var:handback", "var:repo", "var:lastReviewedSha", "var:passes", "var:versionTries"] }, (d) => {
  const h = (parse(d.get("var:handback")) ?? {}) as Record<string, any>;
  const last = d.get("var:lastReviewedSha") as string | undefined;
  const revisit = Number(d.get("var:passes") ?? 1) > 1;
  const problems = handbackProblems(h, String(d.get("var:repo")), VERSION, last, revisit);
  const packages = parse(h.packages) as { name: string; version: string }[] | undefined;
  if (!Array.isArray(packages) || !packages.length) problems.push("handback.packages must list each package with its new version");
  else for (const p of packages) if (!p.name || !/^\d+\.\d+\.\d+/.test(String(p.version ?? ""))) problems.push(`package ${p.name ?? "?"} needs a semver version`);
  if (problems.length) return bounded(d, "versionTries", "VersionPr", problems);
  return {
    event: "handedBack",
    assign: { ...CLEAR, pr: Number(norm(h.pr).replace(/^#/, "")), head: norm(h.headSha).toLowerCase(), packages, versionTries: 0, stage: "Gate version" },
  };
});

type Finding = { id: string; summary?: string; class: string; severity: string; failOpen?: unknown; grantsAuthority?: unknown; productionPath?: unknown; belowGate?: unknown; needsHuman?: string };

export const Review = observe({ watch: ["file:/review.md", "var:findings", "var:reviewedSha", "var:filed", "var:head", "var:pr", "var:repo", "var:passes", "var:reviewTries", "var:filedAll"] }, (d) => {
  const text = String(d.get("file:/review.md") ?? "");
  const head = String(d.get("var:head"));
  const passes = Number(d.get("var:passes") ?? 1);
  const findings = parse(d.get("var:findings")) as Finding[] | undefined;
  const problems: string[] = [];
  const header = `Reviewed: ${d.get("var:repo")}#${d.get("var:pr")} at ${head}`;
  if (!text.split("\n").some((l) => l.trim() === header)) problems.push(`review.md has no line "${header}"`);
  if (!text.split("\n").some((l) => l.trim() === `Pass: ${passes}`)) problems.push(`review.md has no line "Pass: ${passes}"`);
  if (norm(d.get("var:reviewedSha")).toLowerCase() !== head) problems.push(`reviewedSha must be the head ${head}`);
  if (!Array.isArray(findings)) problems.push("findings must be a JSON array (empty when none)");
  else for (const f of findings) {
    if (!f.id) problems.push("a finding has no id");
    if (!CLASSES.includes(norm(f.class).toLowerCase())) problems.push(`finding ${f.id}: class must be one of ${CLASSES.join(", ")}`);
    if (!SEVERITIES.includes(norm(f.severity).toLowerCase())) problems.push(`finding ${f.id}: severity must be one of ${SEVERITIES.join(", ")}`);
  }
  if (problems.length) return bounded(d, "reviewTries", "Review", problems);
  const filed = (parse(d.get("var:filed")) as string[] | undefined) ?? [];
  const filedAll = [...new Set([...((d.get("var:filedAll") as string[]) ?? []), ...filed])];
  return { event: "reviewed", assign: { findingList: findings, lastReviewedSha: head, reviewTries: 0, filedAll } };
});

// The rubric, as the trigger can read it from the findings' own flags.
export const Judge = observe({ watch: ["file:/verdict.md", "var:judged", "var:decision", "var:fixes", "var:humanSteps", "var:findingList", "var:passes", "var:kind", "var:current", "var:judgeTries", "var:gateFixes"] }, (d) => {
  const verdict = String(d.get("file:/verdict.md") ?? "");
  const findings = (d.get("var:findingList") as Finding[]) ?? [];
  const judged = parse(d.get("var:judged")) as { id: string; severity: string; class: string; reason?: string }[] | undefined;
  const fixes = parse(d.get("var:fixes")) as { id: string; row?: string; gate?: string }[] | undefined;
  const decision = norm(d.get("var:decision"));
  const steps = String(d.get("var:humanSteps") ?? "").trim();
  const passes = Number(d.get("var:passes") ?? 1);
  const problems: string[] = [];
  if (!Array.isArray(judged)) problems.push("judged must be a JSON array");
  if (!Array.isArray(fixes)) problems.push("fixes must be a JSON array (empty when none)");
  if (!DECISIONS.includes(decision)) problems.push(`decision must be one of ${DECISIONS.join(", ")}`);
  if (problems.length) return bounded(d, "judgeTries", "Judge", problems);
  const j = judged as NonNullable<typeof judged>;
  for (const f of findings) {
    const g = j.find((x) => x.id === f.id);
    if (!g) { problems.push(`finding ${f.id} is not judged`); continue; }
    const sev = norm(g.severity).toLowerCase();
    if (!SEVERITIES.includes(sev)) problems.push(`finding ${f.id}: severity "${g.severity}" is not one of ${SEVERITIES.join(", ")}`);
    if (!String(g.reason ?? "").trim()) problems.push(`finding ${f.id} has no reason`);
    if (truthy(f.grantsAuthority) && norm(g.class).toLowerCase() !== "d") problems.push(`finding ${f.id} newly grants authority: class d, whatever data loss is shown`);
    if (truthy(f.failOpen) && rank(sev) < rank("high")) problems.push(`finding ${f.id} fails open: judged high at least, even below the gate`);
    if (!verdict.includes(f.id)) problems.push(`verdict.md does not name finding ${f.id}`);
  }
  const critical = j.some((g) => norm(g.severity).toLowerCase() === "critical");
  const offPath = findings.some((f) => f.productionPath !== undefined && !truthy(f.productionPath));
  const human = findings.some((f) => String(f.needsHuman ?? "").trim());
  if (offPath && decision !== "reproduce") problems.push("a test off the production path is no evidence: ask the reviewer to reproduce the fix (decision reproduce)");
  if (!offPath && decision === "reproduce") problems.push("no finding has a test off the production path: reproduce is not the decision");
  if (critical && decision === "merge") problems.push("a critical finding is open: re-verify after its fix, or Waiting on human");
  if (human && !offPath && decision !== "waitingOnHuman") problems.push("a finding needs a human's step: decision waitingOnHuman");
  if (decision === "waitingOnHuman" && !steps) problems.push("waitingOnHuman needs humanSteps: the exact steps the human must take");
  if (!/^Decision: \w+/m.test(verdict) || !verdict.includes(`Decision: ${decision}`)) problems.push(`verdict.md has no line "Decision: ${decision}"`);
  for (const x of fixes ?? []) if (!verdict.includes(`<!-- gate: ${x.id}`)) problems.push(`verdict.md has no "<!-- gate: ${x.id} ... -->" line for fix ${x.id}`);
  if (problems.length) return bounded(d, "judgeTries", "Judge", problems);
  const current = d.get("var:current") as Issue | undefined;
  const what = d.get("var:kind") === VERSION ? "the version pull request" : current?.ref;
  if (decision === "merge") {
    const gateFixes = [...((d.get("var:gateFixes") as unknown[]) ?? []), ...(fixes ?? []).map((x) => ({ what, id: x.id, row: x.row }))];
    return { event: "merge", assign: { judgeTries: 0, gateFixes, stage: d.get("var:kind") === VERSION ? "Release" : `Land ${current?.ref}` } };
  }
  if (decision === "waitingOnHuman") return { event: "waitingOnHuman", assign: { judgeTries: 0, holdWhat: what, holdSteps: steps, stage: `Hold ${what}` } };
  if (passes >= MAX_PASSES) {
    const open = j.filter((g) => norm(g.severity).toLowerCase() === "critical").map((g) => g.id).join(", ") || "the reproduction";
    return {
      event: "passesExhausted",
      facts: { reason: `Check: ${open} still open after ${passes} passes.` },
      assign: { judgeTries: 0, holdWhat: what, holdSteps: steps || `Decide on ${open}, still open after ${passes} gate passes; see verdict.md.`, stage: `Hold ${what}` },
    };
  }
  const reason = decision === "reproduce" ? "Reproduce the fix through the shipped dependencies: the earlier test bypasses the production path." : undefined;
  return decision === "reproduce"
    ? { event: "reproduce", facts: { reason }, assign: { judgeTries: 0, passes: passes + 1, findings: undefined, reviewedSha: undefined } }
    : { event: "reverify", facts: { reason: "Re-verify: apply the critical fix in verdict.md." }, assign: { judgeTries: 0, passes: passes + 1, stage: d.get("var:kind") === VERSION ? "VersionPr" : `Fix ${current?.ref}` } };
});

export const MergeRoute = observe({ watch: ["var:kind"] }, (d) =>
  d.get("var:kind") === VERSION ? { event: "toRelease", assign: { route: "release" } } : { event: "toLand", assign: { route: "land" } },
);
export const FixRoute = observe({ watch: ["var:kind"] }, (d) =>
  d.get("var:kind") === VERSION ? { event: "toVersionPr", assign: { route: "version" } } : { event: "toFix", assign: { route: "fix" } },
);

export const Land = observe({ watch: ["var:landing", "var:current", "var:position", "var:landedList", "var:landTries", "var:pr"] }, (d) => {
  const l = (parse(d.get("var:landing")) ?? {}) as Record<string, any>;
  const current = d.get("var:current") as Issue;
  const problems: string[] = [];
  if (Number(norm(l.pr).replace(/^#/, "")) !== Number(d.get("var:pr"))) problems.push(`landing.pr must be ${d.get("var:pr")}`);
  if (!truthy(l.merged) || !SHA.test(norm(l.mergeSha).toLowerCase())) problems.push("the pull request is not recorded merged with its merge SHA");
  if (!truthy(l.recordPosted)) problems.push("the gate record is not recorded posted");
  if (!truthy(l.closed)) problems.push(`${current.ref} is not recorded closed`);
  if (problems.length) return reread(d, "landTries", `Land ${current.ref}`, problems, l);
  const landedList = [...((d.get("var:landedList") as unknown[]) ?? []), { ref: current.ref, title: current.title, pr: Number(d.get("var:pr")), mergeSha: norm(l.mergeSha).toLowerCase() }];
  return { event: "landed", assign: { landedList, position: Number(d.get("var:position") ?? 0) + 1, landTries: 0 } };
});

export const Hold = observe({ watch: ["var:hold", "var:holdWhat", "var:holdSteps", "var:kind", "var:heldList", "var:holdTries", "var:pr"] }, (d) => {
  const h = (parse(d.get("var:hold")) ?? {}) as Record<string, any>;
  const what = String(d.get("var:holdWhat"));
  const problems: string[] = [];
  if (!String(h.commentId ?? "").trim()) problems.push("no Waiting on human comment id");
  if (!truthy(h.prOpen)) problems.push("the held pull request must stay open");
  if (problems.length) return reread(d, "holdTries", `Hold ${what}`, problems, h);
  const heldList = [...((d.get("var:heldList") as unknown[]) ?? []), { what, pr: d.get("var:pr"), steps: d.get("var:holdSteps"), commentId: h.commentId }];
  return { event: "held", assign: { heldList, laneEnd: d.get("var:kind") === ISSUE ? "blocked" : "finished", holdTries: 0 } };
});

// Lower layers release first: wait until each has a released marker; one that did not release holds this release.
export const AwaitLower = observe({ watch: ["shared:/released/*", "var:waitFor", "var:pr"] }, (d) => {
  const waitFor = (d.get("var:waitFor") as string[]) ?? [];
  const names = d.list("shared:/released").map((f) => f.name);
  const safe = (r: string) => r.replace("/", "__");
  const ok = (r: string) => names.includes(`${safe(r)}--ok.json`);
  const ended = (r: string) => ok(r) || names.includes(`${safe(r)}--failed.json`);
  if (!waitFor.every(ended)) return undefined;
  const failed = waitFor.filter((r) => !ok(r));
  if (!failed.length) return { event: "clear", assign: { lowerFailed: [], stage: "Release" } };
  return {
    event: "lowerHeld",
    assign: {
      lowerFailed: failed, holdWhat: "the version pull request", stage: "Hold the version pull request",
      holdSteps: `Release ${failed.join(", ")} first (lower layer), then merge version pull request #${d.get("var:pr")}.`,
    },
  };
});

export const Release = observe({ watch: ["var:release", "var:packages", "var:releaseTries"] }, (d) => {
  const r = (parse(d.get("var:release")) ?? {}) as Record<string, any>;
  const packages = (d.get("var:packages") as { name: string; version: string }[]) ?? [];
  const status = norm(r.status);
  const versions = (parse(r.versions) ?? {}) as Record<string, string>;
  const problems: string[] = [];
  if (status === RELEASED) {
    if (!truthy(r.merged)) problems.push("released needs the version pull request merged");
    for (const p of packages) if (norm(versions[p.name]) !== p.version) problems.push(`npm view does not show ${p.name}@${p.version} (recorded ${versions[p.name] ?? "nothing"})`);
  } else if (status === FIRST) {
    if (truthy(r.merged)) problems.push("a brand-new package's version pull request stays open");
    if (!String(r.commentId ?? "").trim()) problems.push("no Waiting on human: first publish comment id");
  } else if (status === TRUST) {
    if (!String(r.commentId ?? "").trim()) problems.push("no comment id for the npm trust github commands");
  } else problems.push(`release.status must be ${RELEASED}, ${FIRST} or ${TRUST}`);
  if (problems.length) return reread(d, "releaseTries", "Release", problems, r);
  const releaseResult = { status, merged: truthy(r.merged), versions, commentId: r.commentId ?? "", packages, steps: String(r.steps ?? "") };
  const assign = { releaseResult, laneEnd: "finished", releaseTries: 0 };
  return status === RELEASED ? { event: "released", assign } : status === FIRST ? { event: "firstPublishNeeded", assign } : { event: "trustMissing", assign };
});

export const Stopped = observe({ watch: ["var:stage", "var:stopReason"] }, (d) => ({
  event: "stopped",
  assign: { laneEnd: "notDone", stopReason: String(d.get("var:stopReason") ?? "") || `${d.get("var:stage") ?? "a step"} failed` },
}));

export const Record = observe({ watch: ["var:recorded", "var:laneEnd"] }, (d) => {
  if (!d.get("var:recorded")) return undefined;
  const end = d.get("var:laneEnd");
  return end === "blocked" ? { event: "blocked", assign: { route: "blocked" } } : end === "notDone" ? { event: "notDone", assign: { route: "stopped" } } : { event: "finished", assign: { route: "done" } };
});
