// Followup's handlers: spawning the lanes, gathering their results from the shared data, the branch form
// and the report. The agent states (Collect, Claim, Prepare, Checkpoint, MarkTicket) have no handler.
type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  files: { write(p: string, c: string): Promise<void> };
  shared: { read(p: string): Promise<Shared | undefined> };
  form(id: string, o?: { message?: string; default?: Record<string, unknown> }): unknown;
  spawn(key: string, r: { process: string; parameters?: Record<string, unknown> }): unknown;
};

const repoName = (repo: string) => repo.split("/")[1];

export function Lanes(ctx: Ctx) {
  const v = ctx.variables;
  const notes = (repo: string) => (v.repoNoteList ?? []).find((n: any) => n.repo === repo) ?? {};
  const common = (repo: string) => ({ repo, origin: `${v.origins}/${repoName(repo)}.git`, notes: notes(repo), docs: v.docs, briefs: v.briefs });
  let keys: string[];
  if (ctx.visit === 1 || !v.relaunch) {
    const lanes: any[] = v.laneList ?? [];
    keys = lanes.map((l) => `lane-${repoName(l.repo)}`);
    lanes.forEach((l, i) => ctx.spawn(keys[i], { process: "Lane", parameters: { key: keys[i], ...common(l.repo), issues: l.issues, branch: v.branch } }));
  } else {
    const r = v.relaunch;
    keys = [r.key];
    ctx.spawn(r.key, { process: "Lane", parameters: { key: r.key, ...common(r.repo), issues: r.issues, branch: r.branch } });
  }
  v.pending = keys;
  v.spawned = [...new Set([...(v.spawned ?? []), ...keys])];
}

export async function Gather(ctx: Ctx) {
  const v = ctx.variables;
  const results: any[] = [];
  for (const key of v.spawned ?? []) {
    const s = await ctx.shared.read(`lanes/${key}.json`);
    if (s) results.push(JSON.parse(s.content));
  }
  const table: any[] = []; const fixed: any[] = []; const filed: string[] = []; const waiting: string[] = [];
  for (const r of results) {
    const release = r.release?.status === "published" ? r.release.versions.map((x: any) => `${x.name}@${x.version}`).join(", ")
      : r.release?.status === "waiting" ? `${r.repo}#${r.release.pr} waiting on human` : "not released";
    for (const m of r.merged ?? []) { table.push({ issue: m.issue, pr: `${r.repo}#${m.pr}`, release }); for (const f of m.fixed ?? []) fixed.push({ issue: m.issue, ...f }); }
    if (r.held) table.push({ issue: r.held.issue, pr: `${r.repo}#${r.held.pr} (open)`, release: "not released" });
    filed.push(...(r.filed ?? []));
    waiting.push(...(r.waiting ?? []));
  }
  for (const d of v.declined ?? [])
    waiting.push(`Waiting on human: a branch name for the rest of the ${d.repo} lane (${(d.remaining ?? []).join(", ") || "its release"}), then restart it`);
  v.laneResults = results; v.table = table; v.fixedFindings = fixed; v.filedList = [...new Set(filed)]; v.waitingList = waiting;
}

export function AskBranch(ctx: Ctx) {
  const l = ctx.variables.blockedLane ?? {};
  const note = ctx.variables.note ? `${ctx.variables.note} ` : "";
  ctx.form("branchName", { message: `${note}The ${l.repo} lane stopped: ${l.held?.issue ?? "a pull request"} is left open on ${l.branch}. Remaining: ${(l.remaining ?? []).join(", ") || "the release"}. Give another branch name for the rest of the lane.` });
}

export async function Report(ctx: Ctx) {
  const v = ctx.variables;
  const waiting: string[] = v.waitingList ?? [];
  const lines = ["# Follow-up report", "", "## Waiting on human", ""];
  lines.push(...(waiting.length ? waiting.map((w, i) => `${i + 1}. ${w}`) : ["None."]));
  lines.push("", "## Issues", "", "| issue | pull request | release |", "| --- | --- | --- |");
  for (const r of v.table ?? []) lines.push(`| ${r.issue} | ${r.pr} | ${r.release} |`);
  lines.push("", "## Set aside", "");
  lines.push(...((v.setAsideList ?? []).map((s: any) => `- ${s.ref}: ${s.reason}`)), "");
  lines.push("## Gate findings fixed before merging", "", ...((v.fixedFindings ?? []).map((f: any) => `- ${f.issue} ${f.finding}: ${f.row}`)), "");
  lines.push("## Issues filed along the way", "", ...((v.filedList ?? []).map((f: string) => `- ${f}`)), "");
  await ctx.files.write("report.md", lines.join("\n"));
  v.reported = waiting.length;
}
