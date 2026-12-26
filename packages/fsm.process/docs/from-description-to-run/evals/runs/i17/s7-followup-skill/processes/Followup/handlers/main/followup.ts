// Followup's handlers: spawn the lanes, gather their results, open the human's form.
// Handlers run on every visit and after a reload: set values, never increment; write only through ctx.
type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  previousReason?: string;
  shared: { read(p: string): Promise<Shared | undefined> };
  form(id: string, o?: { message?: string; default?: Record<string, unknown> }): unknown;
  spawn(key: string, r: { process: string; parameters?: Record<string, unknown> }): unknown;
};
type LaneEntry = { repo: string; layer: number; issues: unknown[] };

const safe = (repo: string) => repo.replace("/", "__");

// One lane per repository, all at once; a later visit starts only the lanes restarted on a new branch.
// Each lane waits, before its release, for the lanes of lower layers.
export function Lanes(ctx: Ctx) {
  const lanes: LaneEntry[] = ctx.variables.laneList ?? [];
  const prep: { repo: string }[] = ctx.variables.prepList ?? [];
  const lower = (l: LaneEntry) => lanes.filter((o) => Number(o.layer) < Number(l.layer)).map((o) => o.repo);
  const work = ctx.visit === 1 || !ctx.variables.respawn
    ? lanes.map((l) => ({ lane: l, branch: ctx.variables.branch as string, issues: l.issues }))
    : (ctx.variables.respawn as { repo: string; branch: string; issues: unknown[] }[]).map((r) => ({
        lane: lanes.find((l) => l.repo === r.repo) as LaneEntry, branch: r.branch, issues: r.issues,
      }));
  const keys: string[] = [];
  for (const w of work) {
    const key = `lane-${safe(w.lane.repo)}-r${ctx.visit}`;
    keys.push(key);
    ctx.spawn(key, {
      process: "Lane",
      parameters: {
        repo: w.lane.repo, layer: Number(w.lane.layer), branch: w.branch, issues: w.issues,
        prep: prep.find((p) => p.repo === w.lane.repo) ?? {}, waitFor: lower(w.lane),
        docsDir: ctx.variables.docsDir, round: ctx.visit,
      },
    });
  }
  ctx.variables.pending = keys;
  ctx.variables.laneRound = ctx.visit;
}

// Results by repository; a restarted lane's result replaces the entries of the issues it worked.
export async function Gather(ctx: Ctx) {
  const lanes: LaneEntry[] = ctx.variables.laneList ?? [];
  const results: Record<string, any> = { ...(ctx.variables.results ?? {}) };
  for (const l of lanes) {
    const f = await ctx.shared.read(`lanes/${safe(l.repo)}.json`);
    if (!f) continue;
    const r = JSON.parse(f.content);
    const prev = results[l.repo];
    if (prev && Number(prev.round) >= Number(r.round)) continue;
    const issues = prev
      ? prev.issues.map((i: any) => r.issues.find((n: any) => n.ref === i.ref) ?? i)
      : r.issues;
    results[l.repo] = { ...r, issues, filed: [...(prev?.filed ?? []), ...(r.filed ?? [])], gateFixes: [...(prev?.gateFixes ?? []), ...(r.gateFixes ?? [])] };
  }
  ctx.variables.results = results;
  ctx.variables.blockedRepos = Object.entries(results)
    .filter(([, r]) => r.end === "blocked" && Number(r.round) === Number(ctx.variables.laneRound))
    .map(([repo]) => repo);
}

// Shows each blocked lane, its open pull request and what is left; a re-ask shows the trigger's note.
export function BranchAsk(ctx: Ctx) {
  const results: Record<string, any> = ctx.variables.results ?? {};
  const lines = (ctx.variables.blockedRepos as string[]).map((repo) => {
    const r = results[repo];
    const held = (r.issues ?? []).find((i: any) => i.state === "waitingOnHuman");
    const left = (r.remaining ?? []).map((i: any) => i.ref).join(", ") || "the release only";
    return `${repo} (branch ${r.branch}): pull request #${held?.pr ?? "?"} for ${held?.ref ?? "?"} is open; left: ${left}.`;
  });
  const base = "Some lanes are blocked by an open pull request. Give each a new branch name, one line per repository: owner/repo: branch.";
  ctx.form("branches", { message: [ctx.variables.note || "", base, ...lines].filter(Boolean).join("\n") });
}
