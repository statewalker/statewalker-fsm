// Followup's triggers: Collect checks the lanes (exactly one place per issue, the order rules),
// Lanes joins this round's children, Gather routes blocked lanes to AskBranch, HandOff checks the
// report and the checkpoint and ends on whether anything waits on a human.
import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };
type Job = { status: string; outcome?: { status: string; event?: string } };
type Issue = { ref: string; kind?: string; title?: string; buildsOn?: string };
type LaneSpec = { repo: string; layer?: number; issues: Issue[]; notes?: string };
type LaneResult = { repo: string; end: string; merged: unknown[]; waiting: string[]; remaining: Issue[]; branch: string };

const parse = (v: unknown): any => {
  if (v === undefined || v === null) return undefined;
  if (typeof v !== "string") return v;
  try { return JSON.parse(v); } catch { return null; }
};
const refRe = /^([\w.-]+\/[\w.-]+)#(\d+)$/;

function collectProblems(lanes: any, aside: any): string[] {
  const out: string[] = [];
  if (!Array.isArray(lanes)) return ["lanes is not a JSON array"];
  if (!Array.isArray(aside)) return ["setAside is not a JSON array"];
  const seen = new Map<string, number>();
  const count = (r: string) => seen.set(r, (seen.get(r) ?? 0) + 1);
  let layer = -Infinity;
  for (const lane of lanes as LaneSpec[]) {
    if (!lane?.repo || !Array.isArray(lane.issues) || lane.issues.length === 0) { out.push(`a lane has no repo or no issues`); continue; }
    const l = Number(lane.layer ?? 0);
    if (l < layer) out.push(`lane ${lane.repo} (layer ${l}) comes after a higher layer`);
    layer = Math.max(layer, l);
    lane.issues.forEach((issue, i) => {
      const m = refRe.exec(String(issue?.ref ?? "").trim());
      if (!m) { out.push(`"${issue?.ref}" is not an owner/repo#n reference`); return; }
      count(issue.ref);
      if (m[1] !== lane.repo) out.push(`${issue.ref} is in the lane of ${lane.repo}`);
      const dep = issue.buildsOn ? lane.issues.findIndex((o) => o.ref === issue.buildsOn) : -1;
      if (dep > i) out.push(`${issue.ref} builds on ${issue.buildsOn}, which comes after it`);
      lane.issues.slice(i + 1).forEach((later) => {
        const related = later.buildsOn === issue.ref || issue.buildsOn === later.ref;
        if (!related && issue.kind === "feature" && later.kind === "bug") out.push(`feature ${issue.ref} comes before bug ${later.ref}`);
      });
    });
  }
  for (const a of aside as { ref: string; reason?: string }[]) {
    count(String(a?.ref));
    if (!String(a?.reason ?? "").trim()) out.push(`${a?.ref} is set aside with no reason`);
  }
  for (const [ref, n] of seen) if (n > 1) out.push(`${ref} sits in ${n} places`);
  return out;
}

export const Collect = observe({ watch: ["var:lanes", "var:setAside", "var:collectTries"] }, (d) => {
  const lanes = parse(d.get("var:lanes"));
  const aside = parse(d.get("var:setAside"));
  const tries = (d.get("var:collectTries") as number | undefined) ?? 0;
  const problems = collectProblems(lanes, aside);
  if (problems.length === 0) return { event: "collected", assign: { laneList: lanes, setAsideList: aside, collectTries: 0, collectProblem: "" } };
  const reason = `The collected lanes break the rules: ${problems.join("; ")}`;
  if (tries < 2) return { event: "unordered", facts: { reason }, assign: { collectTries: tries + 1 } };
  return { event: "checkFailed", assign: { collectTries: tries + 1, setAsideList: Array.isArray(aside) ? aside : [], collectProblem: `${reason} (after three collections)` } };
});

export const AnyLanes = observe({ watch: ["var:laneList"] }, (d) => {
  const lanes = (d.get("var:laneList") as LaneSpec[] | undefined) ?? [];
  return lanes.length > 0 ? { event: "some", assign: { route: "lanes" } } : { event: "none", assign: { route: "none" } };
});

export const Lanes = observe({ watch: ["job:*", "var:pending"] }, (d) => {
  const keys = (d.get("var:pending") as string[] | undefined) ?? [];
  const jobs = keys.map((k) => d.get(`job:${k}`) as Job | undefined);
  return keys.length && jobs.every((j) => j?.status === "done") ? "settled" : undefined;
});

export const Gather = observe({ watch: ["var:laneResults", "var:blockedRepos"] }, (d) => {
  const results = d.get("var:laneResults") as LaneResult[] | undefined;
  const blocked = d.get("var:blockedRepos") as string[] | undefined;
  if (!results || !blocked) return undefined;
  return blocked.length > 0 ? "blocked" : "gathered";
});

export const AskBranch = observe({ watch: ["form:branches", "var:laneResults", "var:blockedRepos", "var:laneList"] }, (d) => {
  const r = d.get("form:branches") as Request | undefined;
  if (r?.status === "declined") return { event: "declined", assign: { branchAnswer: "declined", branchNote: "" } };
  if (r?.status !== "answered") return undefined;
  const text = String(r.answer?.value?.branches ?? "");
  const given = new Map<string, string>();
  for (const line of text.split(/\n|,/)) {
    const m = /^\s*([\w.-]+\/[\w.-]+)\s*:\s*(\S+)\s*$/.exec(line);
    if (m) given.set(m[1], m[2]);
  }
  const results = (d.get("var:laneResults") as LaneResult[] | undefined) ?? [];
  const lanes = (d.get("var:laneList") as LaneSpec[] | undefined) ?? [];
  const blocked = (d.get("var:blockedRepos") as string[] | undefined) ?? [];
  const missing: string[] = [];
  const rerun = blocked.map((repo) => {
    const res = results.find((x) => x.repo === repo);
    const branch = given.get(repo);
    if (!branch || branch === res?.branch) missing.push(`${repo} needs a new branch name (not ${res?.branch ?? "its current branch"})`);
    return { repo, branch, issues: res?.remaining ?? [], notes: lanes.find((l) => l.repo === repo)?.notes ?? "", previous: res };
  });
  if (missing.length) return { event: "unusable", assign: { branchAnswer: "unusable", branchNote: `The last answer was not usable: ${missing.join("; ")}.` } };
  return { event: "given", assign: { rerun, branchAnswer: "given", branchNote: "" } };
});

export const HandOff = observe(
  { watch: ["file:/report.md", "file:/posted.md", "file:/handoff.md", "var:noteWritten", "var:laneResults", "var:collectProblem", "var:rootTicket", "var:branchAnswer"] },
  (d) => {
    const report = d.get("file:/report.md") as string | undefined;
    const posted = d.get("file:/posted.md") as string | undefined;
    if (!report || !posted) return "failed";
    const results = (d.get("var:laneResults") as LaneResult[] | undefined) ?? [];
    const problem = String(d.get("var:collectProblem") ?? "");
    const waiting = !!problem || results.some((r) => r.end !== "finished" || r.waiting.length > 0 || r.remaining.length > 0);
    const root = String(d.get("var:rootTicket") ?? "").replace(/["'\s]/g, "");
    const note = String(d.get("var:noteWritten")).toLowerCase() === "true";
    if (root && !posted.includes("Progress:")) return "failed";
    if (waiting && !report.trimStart().startsWith("## Blocked on you")) return "failed";
    if (waiting && root && !/ready-for-human|Waiting on human:/.test(posted)) return "failed";
    if (note && !d.get("file:/handoff.md")) return "failed";
    return waiting ? "waitingOnHuman" : "resolved";
  },
);
