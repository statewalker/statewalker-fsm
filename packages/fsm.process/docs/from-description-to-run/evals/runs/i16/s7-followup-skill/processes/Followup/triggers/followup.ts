// Followup's triggers: one per leaf, named as the state.
import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { value?: any; reason?: string } };
type Job = { status: string; outcome?: { status: string; event?: string } };
type Issue = { ref: string; number: number; title?: string; kind: string; buildsOn?: string[]; risk?: string };
type Lane = { repo: string; layer: number; issues: Issue[] };

const READY = "ready-for-human";
const WAYFINDER = "wayfinder";

// A structured value may arrive as JSON text: parse once.
const parse = (v: unknown): any => (typeof v === "string" && "[{".includes(v.trim().charAt(0)) ? JSON.parse(v) : v);
const norm = (v: unknown) => String(v ?? "").replace(/["'\s]/g, "");
const list = (v: unknown): any[] => (Array.isArray(parse(v)) ? parse(v) : []);
const repoOf = (ref: string) => ref.split("#")[0];

// The order the source asks within a lane: what an issue builds on first, then bugs before features, then by number.
function expectedOrder(issues: Issue[]): string[] {
  const left = [...issues];
  const out: string[] = [];
  const key = (i: Issue) => [i.kind === "bug" ? 0 : 1, Number(i.number)];
  while (left.length) {
    const ready = left.filter((i) => (i.buildsOn ?? []).every((b) => out.includes(b) || !left.some((o) => o.ref === b)));
    const pool = ready.length ? ready : left; // a cycle: fall back to the plain order
    pool.sort((a, b) => key(a)[0] - key(b)[0] || key(a)[1] - key(b)[1]);
    out.push(pool[0].ref);
    left.splice(left.indexOf(pool[0]), 1);
  }
  return out;
}

function collectionProblems(c: any): string[] {
  const problems: string[] = [];
  if (!c || typeof c !== "object") return ["collection is missing"];
  const lanes: Lane[] = list(c.lanes);
  const setAside: { ref: string; reason: string }[] = list(c.setAside);
  const checked: string[] = list(c.checked).map(norm);
  const placed = [...lanes.flatMap((l) => list(l.issues).map((i: Issue) => norm(i.ref))), ...setAside.map((s) => norm(s.ref))];
  for (const ref of checked) {
    const n = placed.filter((p) => p === ref).length;
    if (n !== 1) problems.push(`${ref} sits in ${n} places, not exactly one`);
  }
  for (const p of placed) if (!checked.includes(p)) problems.push(`${p} is placed but not in checked`);
  for (const s of setAside) if (!String(s.reason ?? "").trim()) problems.push(`${s.ref} is set aside without a reason`);
  for (let i = 1; i < lanes.length; i++)
    if (Number(lanes[i].layer) < Number(lanes[i - 1].layer)) problems.push(`lane ${lanes[i].repo} (layer ${lanes[i].layer}) comes after ${lanes[i - 1].repo} (layer ${lanes[i - 1].layer})`);
  for (const l of lanes) {
    const issues: Issue[] = list(l.issues);
    if (!issues.length) problems.push(`lane ${l.repo} has no issues`);
    for (const i of issues) {
      if (repoOf(norm(i.ref)) !== norm(l.repo)) problems.push(`${i.ref} is not in ${l.repo}`);
      if (!["bug", "feature"].includes(String(i.kind))) problems.push(`${i.ref} kind must be bug or feature`);
    }
    const want = expectedOrder(issues);
    const got = issues.map((i) => i.ref);
    if (want.join() !== got.join()) problems.push(`lane ${l.repo} must be ordered ${want.join(", ")}, not ${got.join(", ")}`);
  }
  return problems;
}

export const Collect = observe({ watch: ["var:collection", "var:collectTries"] }, (d) => {
  const c = parse(d.get("var:collection"));
  const problems = collectionProblems(c);
  if (!problems.length) {
    const lanes: Lane[] = list(c.lanes).map((l: Lane) => ({ ...l, issues: list(l.issues) }));
    const assign = {
      lanes, setAside: list(c.setAside), rootTicket: norm(c.rootTicket), ticketKind: String(c.ticketKind ?? ""),
      collectTries: 0,
    };
    return lanes.length ? { event: "collected", assign } : { event: "nothingToDo", assign };
  }
  const tries = Number(d.get("var:collectTries") ?? 0) + 1;
  const reason = `Check: ${problems.join("; ")}.`;
  return tries >= 3 ? { event: "checkFailed", facts: { reason } } : { event: "revise", facts: { reason }, assign: { collectTries: tries } };
});

// An outside effect: the record goes back once, to re-read the tracker and fix the record only.
export const Claim = observe({ watch: ["var:claims", "var:lanes", "var:claimTries"] }, (d) => {
  const claims = parse(d.get("var:claims")) ?? {};
  const lanes: Lane[] = list(d.get("var:lanes"));
  const claimed = list(claims.claimed).map(norm);
  const missing = lanes.flatMap((l) => l.issues.map((i) => norm(i.ref))).filter((r) => !claimed.includes(r));
  if (!missing.length) return { event: "claimed", assign: { claimTries: 0 } };
  const tries = Number(d.get("var:claimTries") ?? 0) + 1;
  const reason = `Check: no claim recorded for ${missing.join(", ")}.`;
  return tries >= 2
    ? { event: "checkFailed", facts: { reason, claimed, refused: list(claims.refused) } }
    : { event: "revise", facts: { reason }, assign: { claimTries: tries } };
});

export const Prepare = observe({ watch: ["var:preparation", "var:lanes", "var:prepareTries"] }, (d) => {
  const prep = parse(d.get("var:preparation")) ?? {};
  const lanes: Lane[] = list(d.get("var:lanes"));
  const repos: any[] = list(prep.repos);
  const problems: string[] = [];
  for (const l of lanes) {
    const r = repos.find((x) => norm(x.repo) === norm(l.repo));
    if (!r) { problems.push(`no entry for ${l.repo}`); continue; }
    for (const f of ["versionPr", "publishJob", "firstPublish"])
      if (!String(r.release?.[f] ?? "").trim()) problems.push(`${l.repo} has no release.${f}`);
    if (!Array.isArray(parse(r.packages)) || !list(r.packages).length) problems.push(`${l.repo} lists no packages`);
  }
  if (!problems.length) {
    const repoInfo: Record<string, any> = {};
    for (const r of repos) repoInfo[norm(r.repo)] = { deferredBugs: list(r.deferredBugs), packages: list(r.packages), release: r.release };
    return { event: "prepared", assign: { repoInfo, prepareTries: 0 } };
  }
  const tries = Number(d.get("var:prepareTries") ?? 0) + 1;
  const reason = `Check: ${problems.join("; ")}.`;
  return tries >= 3 ? { event: "checkFailed", facts: { reason } } : { event: "revise", facts: { reason }, assign: { prepareTries: tries } };
});

// The join: this round's keys all done (a lane always ends through its Report, failures included).
export const Lanes = observe({ watch: ["job:*", "var:pending"] }, (d) => {
  const keys = ((d.get("var:pending") as { key: string }[] | undefined) ?? []).map((p) => p.key);
  const ended = (j?: Job) => j?.status === "done" && j.outcome?.status !== "failed";
  return keys.length && keys.every((k) => ended(d.get(`job:${k}`) as Job | undefined)) ? "joined" : undefined;
});

export const Gather = observe({ watch: ["var:blockedLanes", "var:laneResults", "var:round"] }, (d) => {
  const results = d.get("var:laneResults") as any[] | undefined;
  const round = d.get("var:round");
  if (!results || !results.some((r) => r.round === round)) return undefined;
  const blocked = (d.get("var:blockedLanes") as any[] | undefined) ?? [];
  return blocked.length ? "blocked" : "gathered";
});

// Asked until usable: each blocked lane needs a branch other than the one its open pull request holds.
export const NewBranch = observe({ watch: ["form:branches", "var:blockedLanes"] }, (d) => {
  const r = d.get("form:branches") as Request | undefined;
  if (r?.status === "declined") return { event: "declined", assign: { branchDeclined: true, note: "" } };
  if (r?.status !== "answered") return undefined;
  const blocked = (d.get("var:blockedLanes") as any[] | undefined) ?? [];
  const branches: Record<string, string> = {};
  for (const line of String(r.answer?.value?.branches ?? "").split(/\n|,/)) {
    const m = /^\s*([\w.-]+\/[\w.-]+)\s*:\s*(\S+)\s*$/.exec(line);
    if (m) branches[m[1]] = m[2];
  }
  const missing = blocked.filter((b) => !branches[b.repo] || branches[b.repo] === b.branch).map((b) => b.repo);
  if (missing.length)
    return { event: "unusable", assign: { note: `Give a new branch, other than the open pull request's, for ${missing.join(", ")}.` } };
  return { event: "branchesGiven", assign: { branches, note: "", branchDeclined: false } };
});

export const Compose = observe({ watch: ["file:/progress.md", "file:/report.md"] }, (d) =>
  d.get("file:/progress.md") && d.get("file:/report.md") ? "composed" : undefined,
);

function handoffProblems(h: any, root: string, kind: string, waiting: string[], note: string): string[] {
  const problems: string[] = [];
  if (!h || typeof h !== "object") return ["handoff is missing"];
  const label = norm(h.label);
  if (root && !norm(h.checkpoint)) problems.push(`no Progress comment recorded on ${root}`);
  if (root && waiting.length) {
    if (kind === WAYFINDER) {
      if (!norm(h.wayfinderComment)) problems.push(`${root} is a Wayfinder ticket: record the Waiting on human comment`);
      if (label === READY) problems.push(`${root} is a Wayfinder ticket: it takes no triage label`);
    } else if (label !== READY) problems.push(`the Waiting on human list is not empty: label ${root} ${READY}`);
  }
  if (!waiting.length && label === READY) problems.push(`the Waiting on human list is empty: no ${READY} label`);
  if (norm(h.note)) {
    if (!note) problems.push("handoff.note is set but handoff-note.md is missing");
    else {
      if (!/\n\|/.test(`\n${note}`)) problems.push("handoff-note.md has no issue → pull request → release table");
      if (!/gate findings/i.test(note)) problems.push("handoff-note.md has no gate findings fixed");
      if (!/issues filed/i.test(note)) problems.push("handoff-note.md has no issues filed");
      if (!/waiting on human/i.test(note) || (waiting.length && !/\n1\. /.test(`\n${note}`))) problems.push("handoff-note.md has no numbered Waiting on human list");
    }
    if (root && !norm(h.noteComment)) problems.push(`no comment linking the note recorded on ${root}`);
  } else if (note) problems.push("handoff-note.md exists but handoff.note is empty");
  return problems;
}

export const Handoff = observe(
  { watch: ["var:handoff", "file:/handoff-note.md", "var:rootTicket", "var:ticketKind", "var:waitingList", "var:handoffTries"] },
  (d) => {
    const h = parse(d.get("var:handoff"));
    const waiting = (d.get("var:waitingList") as string[] | undefined) ?? [];
    const problems = handoffProblems(h, String(d.get("var:rootTicket") ?? ""), String(d.get("var:ticketKind") ?? ""), waiting, String(d.get("file:/handoff-note.md") ?? ""));
    if (!problems.length) return { event: "handedOff", assign: { handoffTries: 0 } };
    const tries = Number(d.get("var:handoffTries") ?? 0) + 1;
    const reason = `Check: ${problems.join("; ")}.`;
    return tries >= 2 ? { event: "checkFailed", facts: { reason, handoff: h } } : { event: "revise", facts: { reason }, assign: { handoffTries: tries } };
  },
);
