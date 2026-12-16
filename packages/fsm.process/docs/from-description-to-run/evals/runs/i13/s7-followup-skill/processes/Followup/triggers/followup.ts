// Followup's triggers. Collect checks the plan (every issue once, lanes by layer, issues by kind,
// dependency and number); Lanes joins this round's lanes by spawn key; Blocked and AskBranch drive the
// rounds for blocked lanes; Handoff checks the ticket marks and the report against the list.
import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };
type Job = { status: string; outcome?: { status: string; event?: string } };
type Issue = { ref: string; number: number; kind: string; title?: string; dependsOn?: string[]; notes?: string };
type LanePlan = { repo: string; layer: number; issues: Issue[] };
type Plan = { rootTicket?: string; wayfinder?: boolean; found?: string[]; lanes?: LanePlan[]; setAside?: { ref: string; reason: string }[] };

const parse = (v: unknown) => (typeof v === "string" && /^[[{]/.test(v.trim()) ? JSON.parse(v) : v);
const ref = (v: unknown) => String(v ?? "").replace(/["'\s]/g, "");

function planProblems(plan: Plan): string[] {
  const problems: string[] = [];
  const lanes = plan.lanes ?? [];
  const aside = plan.setAside ?? [];
  const seen = new Map<string, number>();
  for (const l of lanes) for (const i of l.issues ?? []) seen.set(ref(i.ref), (seen.get(ref(i.ref)) ?? 0) + 1);
  for (const a of aside) seen.set(ref(a.ref), (seen.get(ref(a.ref)) ?? 0) + 1);
  for (const [r, n] of seen) if (n > 1) problems.push(`${r} sits in ${n} places: put it in exactly one lane or set it aside`);
  for (const f of plan.found ?? []) if (!seen.has(ref(f))) problems.push(`${ref(f)} was found but sits in no lane and is not set aside`);
  for (const a of aside) if (!String(a.reason ?? "").trim()) problems.push(`${ref(a.ref)} is set aside with no reason`);
  for (let i = 1; i < lanes.length; i++)
    if (Number(lanes[i].layer) < Number(lanes[i - 1].layer)) problems.push(`lane ${lanes[i].repo} (layer ${lanes[i].layer}) comes after a higher layer`);
  for (const l of lanes) {
    const issues = l.issues ?? [];
    if (!issues.length) problems.push(`lane ${l.repo} has no issue`);
    issues.forEach((it, k) => {
      if (!ref(it.ref).startsWith(`${l.repo}#`)) problems.push(`${ref(it.ref)} is not an issue of ${l.repo}`);
      const later = issues.slice(k + 1);
      if (it.kind !== "bug" && later.some((o) => o.kind === "bug")) problems.push(`in ${l.repo} a bug comes after the feature ${ref(it.ref)}`);
      for (const d of it.dependsOn ?? []) if (later.some((o) => ref(o.ref) === ref(d))) problems.push(`${ref(it.ref)} comes before ${ref(d)}, which it builds on`);
      const next = issues[k + 1];
      if (next && next.kind === it.kind && Number(next.number) < Number(it.number) && !(it.dependsOn ?? []).length && !(next.dependsOn ?? []).length
        && !issues.some((o) => (o.dependsOn ?? []).map(ref).some((x) => x === ref(it.ref) || x === ref(next.ref))))
        problems.push(`${ref(next.ref)} should come before ${ref(it.ref)} (by issue number)`);
    });
  }
  return problems;
}

export const Collect = observe({ watch: ["var:plan", "file:/plan.md", "var:tries"], }, (d) => {
  const plan = parse(d.get("var:plan")) as Plan | undefined;
  if (!plan || !d.get("file:/plan.md")) return undefined;
  const problems = planProblems(plan);
  const tries = Number(d.get("var:tries") ?? 0) + 1;
  if (problems.length) {
    const reason = `Check: ${problems.join("; ")}`;
    return tries >= 3 ? { event: "checkFailed", assign: { tries, planProblems: problems } } : { event: "recheck", facts: { reason }, assign: { tries } };
  }
  const lanes = plan.lanes ?? [];
  const lanePlan = lanes.map((l) => ({
    repo: l.repo,
    layer: Number(l.layer),
    issues: l.issues.map((i) => ({ ...i, ref: ref(i.ref), number: Number(i.number), dependsOn: (i.dependsOn ?? []).map(ref) })),
    waitFor: lanes.filter((o) => Number(o.layer) < Number(l.layer)).map((o) => o.repo),
  }));
  const assign = { tries: 0, lanePlan, setAside: plan.setAside ?? [], rootTicket: ref(plan.rootTicket), wayfinder: plan.wayfinder === true };
  return { event: lanePlan.length ? "collected" : "empty", assign };
});

export const Lanes = observe({ watch: ["job:*", "var:pending"] }, (d) => {
  const keys = (d.get("var:pending") as string[] | undefined) ?? [];
  const jobs = keys.map((k) => d.get(`job:${k}`) as Job | undefined);
  return keys.length && jobs.every((j) => j?.status === "done") ? "joined" : undefined;
});

export const Gather = observe({ watch: ["var:results", "var:spawned"] }, (d) => {
  const results = d.get("var:results") as Record<string, unknown> | undefined;
  const spawned = (d.get("var:spawned") as string[] | undefined) ?? [];
  return results && spawned.every((k) => results[k]) ? "gathered" : undefined;
});

export const Blocked = observe({ watch: ["var:results", "var:asked"] }, (d) => {
  const results = (d.get("var:results") as Record<string, any> | undefined) ?? {};
  const asked = (d.get("var:asked") as string[] | undefined) ?? [];
  const key = Object.keys(results).find((k) => results[k].end === "blocked" && (results[k].remaining ?? []).length && !asked.includes(k));
  if (!key) return { event: "none", assign: { askLane: null } };
  const r = results[key];
  return { event: "ask", assign: { askLane: { key, repo: r.repo, layer: r.layer, branch: r.branch, openPr: r.openPr, remaining: r.remaining, waitFor: r.waitFor ?? [] } } };
});

export const AskBranch = observe({ watch: ["form:branch", "var:askLane", "var:asked", "var:declinedBranches"] }, (d) => {
  const r = d.get("form:branch") as Request | undefined;
  const lane = d.get("var:askLane") as any;
  const asked = (d.get("var:asked") as string[] | undefined) ?? [];
  if (!r || !lane) return undefined;
  if (r.status === "declined") {
    const declinedBranches = [...((d.get("var:declinedBranches") as any[] | undefined) ?? []), { key: lane.key, repo: lane.repo, remaining: lane.remaining.map((i: Issue) => i.ref), branch: lane.branch, openPr: lane.openPr }];
    return { event: "declined", assign: { asked: [...asked, lane.key], declinedBranches, branchNote: "" } };
  }
  if (r.status !== "answered") return undefined;
  const branch = String(r.answer?.value?.branch ?? "").trim();
  if (!branch || branch === lane.branch)
    return { event: "unusable", assign: { branchNote: `"${branch}" holds the open pull request ${lane.openPr}: name another branch.` } };
  const continueLane = { key: lane.key, repo: lane.repo, layer: lane.layer, issues: lane.remaining, waitFor: lane.waitFor, branch };
  return { event: "branchGiven", assign: { continueLane, asked: [...asked, lane.key], branchNote: "" } };
});

export const Compile = observe({ watch: ["var:waitingList", "var:table"] }, (d) =>
  Array.isArray(d.get("var:waitingList")) && Array.isArray(d.get("var:table")) ? "compiled" : undefined,
);

export const Handoff = observe(
  { watch: ["var:handoff", "file:/report.md", "var:waitingList", "var:rootTicket", "var:wayfinder"] },
  (d) => {
    const h = parse(d.get("var:handoff")) as any;
    const report = d.get("file:/report.md") as string | undefined;
    if (!h || !report) return undefined;
    const waiting = (d.get("var:waitingList") as string[] | undefined) ?? [];
    const root = d.get("var:rootTicket") as string | undefined;
    const first = report.trim().split("\n")[0].replace(/[#*_`>]/g, "").trim();
    const problems: string[] = [];
    if (waiting.length && !/^Blocked on you:/i.test(first)) problems.push("report.md does not lead with \"Blocked on you:\"");
    if (!waiting.length && !/^Nothing is blocked on you/i.test(first)) problems.push("report.md does not lead with \"Nothing is blocked on you.\"");
    if (root && h.progress !== "posted") problems.push(`no Progress: comment on ${root}`);
    if (root && waiting.length && d.get("var:wayfinder") !== true && h.labelled !== true) problems.push(`${root} is not labelled ready-for-human`);
    if (root && waiting.length && d.get("var:wayfinder") === true && h.wayfinderComment !== true) problems.push(`${root} (Wayfinder) has no Waiting on human comment`);
    if (problems.length) return { event: "checkFailed", assign: { handoffProblems: problems } };
    return waiting.length ? "waitingOnHuman" : "resolved";
  },
);
