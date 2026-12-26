// Followup's triggers: one per leaf.
import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { value?: any; reason?: string } };
type Job = { status: string; outcome?: { status: string; event?: string } };
type Issue = { ref?: string; number?: number; kind?: string; dependsOn?: string[] };
type LaneEntry = { repo?: string; layer?: number; issues?: Issue[] };

const BUG = "bug";
const FEATURE = "feature";
const parse = (v: unknown) => (typeof v === "string" && "[{".includes(v.trim().charAt(0)) ? JSON.parse(v) : v);
const repoOf = (ref: string) => ref.split("#")[0];
const numOf = (ref: string) => Number(ref.split("#")[1]);

// The collection's rules, as problems (an array, never strings P2 would read as events).
function collectProblems(lanes: LaneEntry[] | undefined, found: any[] | undefined, setAside: any[] | undefined): string[] {
  const out: string[] = [];
  if (!Array.isArray(lanes)) return ["lanes.json is not a JSON list of lanes"];
  if (!Array.isArray(found) || !found.length) return ["found must list every issue the request names"];
  if (!Array.isArray(setAside)) return ["setAside must be a list (empty when none)"];
  const seen = new Map<string, number>();
  const count = (ref: string) => seen.set(ref, (seen.get(ref) ?? 0) + 1);
  const repos = new Set<string>();
  let layer = -Infinity;
  for (const lane of lanes) {
    const repo = String(lane.repo ?? "");
    if (repos.has(repo)) out.push(`${repo} has two lanes`);
    repos.add(repo);
    if (!(Number(lane.layer) >= layer)) out.push(`lanes are not ordered by layer at ${repo}`);
    layer = Number(lane.layer);
    const issues = lane.issues ?? [];
    if (!issues.length) out.push(`${repo}'s lane has no issues`);
    issues.forEach((i) => {
      count(String(i.ref));
      if (repoOf(String(i.ref)) !== repo) out.push(`${i.ref} sits in ${repo}'s lane`);
    });
    for (let a = 0; a < issues.length; a++)
      for (let b = a + 1; b < issues.length; b++) {
        const x = issues[a], y = issues[b];
        if (x.kind !== y.kind) {
          if (x.kind === FEATURE && y.kind === BUG) out.push(`${y.ref} (a bug) must come before ${x.ref} (a feature)`);
        } else if ((x.dependsOn ?? []).includes(String(y.ref))) out.push(`${y.ref} must come before ${x.ref}, which builds on it`);
        else if (!(y.dependsOn ?? []).includes(String(x.ref)) && numOf(String(x.ref)) > numOf(String(y.ref)))
          out.push(`${y.ref} must come before ${x.ref} (by issue number)`);
      }
  }
  for (const s of setAside) {
    count(String(s.ref));
    if (!String(s.reason ?? "").trim()) out.push(`${s.ref} is set aside without a reason`);
  }
  for (const f of found) {
    const n = seen.get(String(f.ref)) ?? 0;
    if (n !== 1) out.push(`${f.ref} sits in ${n} places, not exactly one`);
  }
  for (const ref of seen.keys()) if (!found.some((f) => f.ref === ref)) out.push(`${ref} is not in found`);
  return out;
}

// An agent check with a bounded send-back (no person in the loop): the third failure ends the run.
export const Collect = observe({ watch: ["file:/lanes.json", "var:found", "var:setAside", "var:tries"] }, (d) => {
  let lanes: LaneEntry[] | undefined;
  try {
    lanes = JSON.parse(String(d.get("file:/lanes.json") ?? ""));
  } catch {
    lanes = undefined;
  }
  const problems = collectProblems(lanes, parse(d.get("var:found")), parse(d.get("var:setAside")));
  if (!problems.length) return lanes?.length ? "collected" : "allSetAside";
  const tries = Number(d.get("var:tries") ?? 0) + 1;
  const reason = `Check: ${problems.join("; ")}.`;
  return tries >= 3 ? { event: "checkFailed", facts: { reason } } : { event: "revise", facts: { reason }, assign: { tries } };
});

// Every lane's repository with its origin and release mechanics; a missing one is the agent's failure (it writes nothing).
export const Prepare = observe({ watch: ["file:/repos.json", "file:/lanes.json"] }, (d) => {
  let repos: any[] = [];
  let lanes: LaneEntry[] = [];
  try {
    repos = JSON.parse(String(d.get("file:/repos.json") ?? "[]"));
    lanes = JSON.parse(String(d.get("file:/lanes.json") ?? "[]"));
  } catch {
    return undefined;
  }
  const ok = lanes.every((l) => {
    const r = repos.find((x) => x.repo === l.repo);
    return r && r.origin && r.release && Array.isArray(r.release.packages) && Array.isArray(r.deferredBugs);
  });
  return ok && lanes.length ? "prepared" : undefined;
});

// The join: this round's keys all done; a failed lane never reaches it (`childFailed` is routed first).
export const Lanes = observe({ watch: ["job:*", "var:pending"] }, (d) => {
  const keys = (d.get("var:pending") as string[] | undefined) ?? [];
  return keys.length && keys.every((k) => (d.get(`job:${k}`) as Job | undefined)?.status === "done") ? "joined" : undefined;
});

export const Gather = observe({ watch: ["var:blockedLanes", "file:/summary.json"] }, (d) => {
  const blocked = d.get("var:blockedLanes") as unknown[] | undefined;
  if (!d.get("file:/summary.json") || !Array.isArray(blocked)) return undefined;
  return blocked.length ? "someBlocked" : "noneBlocked";
});

// Asked until given: a blank name or the branch the open pull request holds is re-asked with a note.
export const AskBranch = observe({ watch: ["form:branch", "var:blockedLanes"] }, (d) => {
  const r = d.get("form:branch") as Request | undefined;
  if (r?.status === "declined") return { event: "declined", assign: { status: "declined" } };
  if (r?.status !== "answered") return undefined;
  const name = String(r.answer?.value?.branch ?? "").trim();
  const held = ((d.get("var:blockedLanes") as any[] | undefined) ?? []).map((l) => l.branch);
  if (!name) return { event: "unusable", assign: { branchNote: "Give a branch name." } };
  if (held.includes(name)) return { event: "unusable", assign: { branchNote: `${name} is held by the open pull request: give another name.` } };
  return { event: "branchGiven", assign: { newBranch: name, branchNote: "", status: "answered" } };
});

// The checkpoint and report: the label decision against the list, the report's order, the table's rows.
export const Handoff = observe(
  { watch: ["file:/report.md", "file:/summary.json", "var:checkpoint", "var:labelled", "var:wayfinder", "var:status"] },
  (d) => {
    const report = String(d.get("file:/report.md") ?? "");
    const checkpoint = String(d.get("var:checkpoint") ?? "").trim();
    if (!report.trim() || !checkpoint) return undefined;
    let summary: any = {};
    try {
      summary = JSON.parse(String(d.get("file:/summary.json") ?? "{}"));
    } catch {
      return { event: "failed", facts: { reason: "summary.json is not JSON" } };
    }
    const declined = d.get("var:status") === "declined";
    const waiting = [...(summary.waiting ?? []), ...(declined ? (summary.blocked ?? []).flatMap((b: any) => b.remaining ?? []) : [])];
    const labelled = parse(d.get("var:labelled")) === true || d.get("var:labelled") === "true";
    const wayfinder = parse(d.get("var:wayfinder")) === true || d.get("var:wayfinder") === "true";
    const problems: string[] = [];
    const ticket = checkpoint !== "none"; // a list of references has no root ticket to label
    if (labelled !== (ticket && waiting.length > 0 && !wayfinder)) problems.push(`labelled is ${labelled} with ${waiting.length} waiting, wayfinder ${wayfinder}`);
    const w = report.search(/^## Waiting on human/m), p = report.search(/^## Progress/m);
    if (p < 0) problems.push("report.md has no ## Progress");
    if (waiting.length && (w < 0 || w > p || report.slice(0, w).trim())) problems.push("report.md does not start with ## Waiting on human");
    if (!waiting.length && w >= 0) problems.push("report.md lists Waiting on human with nothing waiting");
    const section = w >= 0 ? report.slice(w, p > w ? p : undefined) : "";
    for (const x of waiting) {
      const ref = String(x.ref ?? x.package ?? x);
      if (!section.includes(ref)) problems.push(`Waiting on human misses ${ref}`);
    }
    for (const row of summary.rows ?? []) if (!report.slice(p).includes(String(row.issue))) problems.push(`Progress misses ${row.issue}`);
    // After posting to the tracker, a wrong report fails at once (no second checkpoint).
    return problems.length ? { event: "failed", facts: { reason: `Check: ${problems.join("; ")}.` } } : "handedOff";
  },
);
