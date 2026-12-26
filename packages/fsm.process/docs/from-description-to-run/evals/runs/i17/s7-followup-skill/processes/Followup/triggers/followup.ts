// Followup's triggers: one per leaf, named as the state.
import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { value?: any; reason?: string } };
type Job = { status: string; outcome?: { status: string; event?: string } };
type Issue = { ref: string; number: number; title?: string; kind: string; dependsOn?: string[]; risk?: string; notes?: string };
type LaneEntry = { repo: string; layer: number; issues: Issue[] };

const REASONS = ["closed", "claimed", "duplicate"];
const KINDS = ["bug", "feature"];
const LIMIT = 3; // three failed checks end on checkFailed (the shared helper's bound)
const REF = /^[\w.-]+\/[\w.-]+#\d+$/;

// A structured value may arrive as JSON text: parse once.
const parse = (v: unknown) => (typeof v === "string" && "[{".includes(v.trim().charAt(0)) ? JSON.parse(v) : v);
const norm = (v: unknown) => String(v ?? "").replace(/["'\s]/g, "");

// The shared bounded check: problems → revise with a reason, the third failure → checkFailed.
function bounded(d: { get(k: string): unknown }, counter: string, problems: string[]) {
  const tries = Number(d.get(`var:${counter}`) ?? 0) + 1;
  const reason = `Check: ${problems.join("; ")}.`;
  if (tries >= LIMIT) return { event: "checkFailed", facts: { reason } };
  return { event: "revise", facts: { reason }, assign: { [counter]: tries } };
}

// Order rules of the done-when: bugs before features, a dependency before its dependent, then by number.
function orderProblems(lane: LaneEntry): string[] {
  const out: string[] = [];
  const pos = new Map(lane.issues.map((x, i) => [x.ref, i]));
  lane.issues.forEach((x, i) => {
    if (!KINDS.includes(x.kind)) out.push(`${x.ref} has kind "${x.kind}", not bug or feature`);
    for (const dep of x.dependsOn ?? []) if (pos.has(dep) && (pos.get(dep) as number) > i) out.push(`${x.ref} builds on ${dep} but comes before it`);
    const next = lane.issues[i + 1];
    if (!next) return;
    const depends = (next.dependsOn ?? []).includes(x.ref) || (x.dependsOn ?? []).includes(next.ref);
    if (x.kind === "feature" && next.kind === "bug" && !(next.dependsOn ?? []).includes(x.ref)) out.push(`${lane.repo}: feature ${x.ref} comes before bug ${next.ref}`);
    else if (x.kind === next.kind && !depends && x.number > next.number) out.push(`${lane.repo}: ${x.ref} comes before ${next.ref} with a lower number`);
  });
  return out;
}

export const Collect = observe({ watch: ["var:lanes", "var:setAside", "var:rootTicket", "var:collectTries"], }, (d) => {
  const lanes = parse(d.get("var:lanes")) as LaneEntry[] | undefined;
  const aside = parse(d.get("var:setAside")) as { ref: string; reason: string; detail?: string }[] | undefined;
  if (!Array.isArray(lanes) || !Array.isArray(aside)) return bounded(d, "collectTries", ["lanes and setAside must both be JSON arrays"]);
  const ticket = norm(d.get("var:rootTicket"));
  const problems: string[] = [];
  if (ticket && !REF.test(ticket)) problems.push(`rootTicket "${ticket}" is not owner/repo#n or empty`);
  const seen = new Map<string, number>();
  for (const l of lanes) for (const x of l.issues ?? []) seen.set(x.ref, (seen.get(x.ref) ?? 0) + 1);
  for (const a of aside) {
    seen.set(a.ref, (seen.get(a.ref) ?? 0) + 1);
    if (!REASONS.includes(norm(a.reason))) problems.push(`${a.ref} is set aside for "${a.reason}", not closed, claimed or duplicate`);
  }
  for (const [ref, n] of seen) {
    if (!REF.test(ref)) problems.push(`"${ref}" is not owner/repo#n`);
    if (n > 1) problems.push(`${ref} sits in more than one place`);
  }
  for (const l of lanes) {
    if (!(l.issues ?? []).length) problems.push(`lane ${l.repo} has no issues`);
    for (const x of l.issues ?? []) if (!x.ref.startsWith(`${l.repo}#`)) problems.push(`${x.ref} is in the lane of ${l.repo}`);
    problems.push(...orderProblems(l));
  }
  lanes.forEach((l, i) => { if (i && Number(lanes[i - 1].layer) > Number(l.layer)) problems.push(`${lanes[i - 1].repo} (layer ${lanes[i - 1].layer}) comes before ${l.repo} (layer ${l.layer})`); });
  if (new Set(lanes.map((l) => l.repo)).size !== lanes.length) problems.push("a repository has two lanes");
  if (problems.length) return bounded(d, "collectTries", problems);
  const assign = { laneList: lanes, asideList: aside, ticket, collectTries: 0 };
  return lanes.length ? { event: "collected", assign } : { event: "nothingToDo", assign };
});

export const Prepare = observe({ watch: ["var:prep", "var:laneList", "var:prepareTries"] }, (d) => {
  const prep = parse(d.get("var:prep")) as { repo: string; deferredBugs?: unknown; release?: Record<string, unknown> }[] | undefined;
  const lanes = (d.get("var:laneList") as LaneEntry[] | undefined) ?? [];
  if (!Array.isArray(prep)) return bounded(d, "prepareTries", ["prep must be a JSON array"]);
  const problems: string[] = [];
  for (const l of lanes) {
    const p = prep.find((x) => x.repo === l.repo);
    if (!p) { problems.push(`no entry for ${l.repo}`); continue; }
    if (!Array.isArray(p.deferredBugs)) problems.push(`${l.repo}: deferredBugs must be a list (empty when none)`);
    for (const k of ["versionPr", "publishJob", "firstPublish"]) if (!String(p.release?.[k] ?? "").trim()) problems.push(`${l.repo}: release.${k} is empty`);
  }
  if (problems.length) return bounded(d, "prepareTries", problems);
  return { event: "prepared", assign: { prepList: prep, prepareTries: 0 } };
});

// The join: this round's keys all ended (a lane ends on a domain end of its own even when a step failed).
export const Lanes = observe({ watch: ["job:*", "var:pending"] }, (d) => {
  const keys = d.get("var:pending") as string[] | undefined;
  const ended = (j?: Job) => j?.status === "done";
  return keys?.length && keys.every((k) => ended(d.get(`job:${k}`) as Job | undefined)) ? "lanesDone" : undefined;
});

export const Gather = observe({ watch: ["var:results", "var:blockedRepos"] }, (d) => {
  const blocked = d.get("var:blockedRepos") as string[] | undefined;
  if (!Array.isArray(blocked)) return undefined;
  return blocked.length ? { event: "branchNeeded", assign: { route: "branch" } } : { event: "gathered", assign: { route: "draft" } };
});

// A list in one text field, one "owner/repo: branch" per line; every blocked repository needs a branch other than its own.
export const BranchAsk = observe({ watch: ["form:branches", "var:blockedRepos", "var:results"] }, (d) => {
  const r = d.get("form:branches") as Request | undefined;
  if (r?.status === "declined") return { event: "declined", assign: { branchDeclined: true, status: "declined", note: "" } };
  if (r?.status !== "answered") return undefined;
  const blocked = (d.get("var:blockedRepos") as string[]) ?? [];
  const results = (d.get("var:results") as Record<string, any>) ?? {};
  const given = new Map<string, string>();
  for (const line of String(r.answer?.value?.branches ?? "").split("\n")) {
    const m = /^\s*([\w.-]+\/[\w.-]+)\s*:\s*(\S+)\s*$/.exec(line);
    if (m) given.set(m[1], m[2]);
  }
  const problems: string[] = [];
  for (const repo of blocked) {
    const b = given.get(repo);
    if (!b) problems.push(`Give ${repo} a branch (a line "${repo}: <branch>").`);
    else if (b === results[repo]?.branch) problems.push(`${repo} needs a branch other than ${b}, which its open pull request blocks.`);
  }
  for (const repo of given.keys()) if (!blocked.includes(repo)) problems.push(`${repo} is not a blocked lane.`);
  if (problems.length) return { event: "unusable", assign: { note: problems.join(" ") } };
  const respawn = blocked.map((repo) => ({ repo, branch: given.get(repo), issues: results[repo]?.remaining ?? [] }));
  return { event: "branchesGiven", assign: { respawn, note: "" } };
});

// What is left for the human, from the lanes' results: issues not merged, releases not done, lanes that failed.
function expectedWaiting(results: Record<string, any>): string[] {
  const out: string[] = [];
  for (const [repo, r] of Object.entries(results ?? {})) {
    for (const i of r.issues ?? []) if (i.state !== "merged") out.push(i.ref);
    if (r.release?.status !== "released") out.push(repo);
  }
  return out;
}

export const Draft = observe({ watch: ["file:/progress.md", "file:/report.md", "file:/handoff.md", "var:waiting", "var:noteNeeded", "var:results", "var:draftTries"] }, (d) => {
  const progress = String(d.get("file:/progress.md") ?? "");
  const report = String(d.get("file:/report.md") ?? "");
  const note = String(d.get("file:/handoff.md") ?? "");
  const waiting = parse(d.get("var:waiting")) as string[] | undefined;
  const noteNeeded = String(d.get("var:noteNeeded")) === "true";
  const results = (d.get("var:results") as Record<string, any>) ?? {};
  const problems: string[] = [];
  if (!Array.isArray(waiting)) return bounded(d, "draftTries", ["waiting must be a JSON array of strings"]);
  if (!/^Progress:/m.test(progress)) problems.push("progress.md has no line starting with Progress:");
  const rows = progress.split("\n").filter((l) => l.trim().startsWith("|"));
  for (const r of Object.values(results)) for (const i of (r as any).issues ?? []) if (!rows.some((l) => l.includes(i.ref))) problems.push(`progress.md has no table row for ${i.ref}`);
  for (const item of expectedWaiting(results)) {
    if (!waiting.some((w) => String(w).includes(item))) problems.push(`waiting names nothing for ${item}`);
    if (!progress.split("\n").some((l) => /^Waiting on human:/.test(l.trim()) && l.includes(item))) problems.push(`progress.md has no Waiting on human: line for ${item}`);
  }
  const first = report.split("\n").find((l) => l.trim()) ?? "";
  const m = /^Blocked on you: (\d+)/.exec(first.trim());
  if (!m || Number(m[1]) !== waiting.length) problems.push(`report.md must start with "Blocked on you: ${waiting.length}"`);
  if (noteNeeded) {
    for (const h of ["## Issues", "## Gate fixes", "## Issues filed", "## Waiting on human"]) if (!note.split("\n").some((l) => l.trim() === h)) problems.push(`handoff.md has no heading "${h}"`);
    if (waiting.length && !/^1\. /m.test(note)) problems.push("handoff.md's Waiting on human list is not numbered");
  }
  if (problems.length) return bounded(d, "draftTries", problems);
  return { event: "drafted", assign: { waitingList: waiting, draftTries: 0 } };
});

export const HasTicket = observe({ watch: ["var:ticket"] }, (d) =>
  String(d.get("var:ticket") ?? "").trim() ? { event: "hasTicket", assign: { route: "checkpoint" } } : { event: "noTicket", assign: { route: "report" } },
);

// A state whose work is the effect: a record failing its check goes back once, to re-read, never to act again.
export const Checkpoint = observe({ watch: ["var:checkpoint", "var:waitingList", "var:noteNeeded", "var:checkpointTries"] }, (d) => {
  const c = (parse(d.get("var:checkpoint")) ?? {}) as Record<string, any>;
  const waiting = (d.get("var:waitingList") as string[]) ?? [];
  const noteNeeded = String(d.get("var:noteNeeded")) === "true";
  const problems: string[] = [];
  if (!String(c.progressComment ?? "").trim()) problems.push("no Progress comment id");
  if (noteNeeded && !String(c.noteComment ?? "").trim()) problems.push("no comment naming the hand-off note");
  const wayfinder = String(c.wayfinder) === "true";
  const labelled = String(c.labelled) === "true";
  if (waiting.length && wayfinder && !String(c.waitingComment ?? "").trim()) problems.push("a Wayfinder ticket with work left needs a Waiting on human comment");
  if (waiting.length && wayfinder && labelled) problems.push("a Wayfinder ticket takes no triage label");
  if (waiting.length && !wayfinder && !labelled) problems.push("the ticket is not labelled ready-for-human");
  if (!waiting.length && labelled) problems.push("nothing is left, yet the ticket is labelled ready-for-human");
  if (!problems.length) return { event: "checkpointed", assign: { checkpointTries: 0 } };
  const tries = Number(d.get("var:checkpointTries") ?? 0) + 1;
  const reason = `Check: ${problems.join("; ")}. Re-read the ticket and correct the record; post nothing again.`;
  return tries >= 2 ? { event: "checkFailed", facts: { reason, posted: c } } : { event: "reread", facts: { reason }, assign: { checkpointTries: tries } };
});

export const HandoffMissed = observe({ watch: ["state:visit"] }, () => ({ event: "missed", assign: { handoffMissed: true } }));

export const Outcome = observe({ watch: ["var:waitingList", "var:handoffMissed"] }, (d) => {
  const waiting = (d.get("var:waitingList") as string[] | undefined) ?? [];
  return waiting.length || d.get("var:handoffMissed") ? { event: "waitingOnHuman", assign: { route: "human" } } : { event: "allMerged", assign: { route: "done" } };
});
