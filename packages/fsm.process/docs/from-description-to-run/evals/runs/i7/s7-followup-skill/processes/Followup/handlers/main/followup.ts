// Followup's handlers: StartLanes spawns one Lane per repository, all at once; Gather reads every
// lane's results from the run's shared data.
type Shared = { content: string; version: string };
type Lane = { repo: string; issues: unknown[]; notes?: string };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  files: { write(p: string, c: string): Promise<void> };
  shared: { read(p: string): Promise<Shared | undefined> };
  spawn(key: string, r: { process: string; parameters?: Record<string, unknown> }): unknown;
};
const BRANCH = "claude/followup";
const slug = (repo: string) => repo.replace(/[^A-Za-z0-9_.-]+/g, "-");

export function StartLanes(ctx: Ctx) {
  const lanes: Lane[] = ctx.variables.lanes ?? [];
  const keys = lanes.map((l) => `lane-${slug(l.repo)}-r${ctx.visit}`);
  lanes.forEach((l, i) =>
    ctx.spawn(keys[i], {
      process: "Lane",
      parameters: {
        repo: l.repo, issues: l.issues, notes: l.notes ?? "",
        tracker: ctx.variables.tracker, docs: ctx.variables.docs, workspace: ctx.variables.workspace,
        branch: ctx.variables.branch ?? BRANCH,
      },
    }),
  );
  ctx.variables.laneKeys = keys;
}

export async function Gather(ctx: Ctx) {
  const lanes: Lane[] = ctx.variables.lanes ?? [];
  const results = [];
  for (const l of lanes) {
    const s = await ctx.shared.read(`lanes/${slug(l.repo)}.json`);
    results.push(s ? JSON.parse(s.content) : { repo: l.repo, ledger: [], release: null, waiting: [{ ref: l.repo, steps: "The lane wrote no results." }] });
  }
  ctx.variables.results = results;
  ctx.variables.waitingTotal = results.reduce((n, r) => n + (r.waiting?.length ?? 0), 0);
  await ctx.files.write("results.json", JSON.stringify(results, null, 2));
}
