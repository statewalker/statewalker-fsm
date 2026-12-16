// Lane's handler: Report copies the lane's result to the run's shared data for the coordinator.
type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  shared: { read(p: string): Promise<Shared | undefined>; write(p: string, c: string, o?: { version?: string }): Promise<string> };
};

export async function Report(ctx: Ctx) {
  const v = ctx.variables;
  const prev = v.previous ?? {};
  const path = `lanes/${String(v.repo).replace(/[^\w.-]+/g, "-")}.json`;
  const result = {
    repo: v.repo,
    end: v.laneEnd === "blocked" || v.laneEnd === "waiting" ? v.laneEnd : "finished",
    merged: v.merged ?? prev.merged ?? [],
    waiting: v.waiting ?? prev.waiting ?? [],
    fixed: v.fixedAll ?? prev.fixed ?? [],
    filed: v.filedAll ?? prev.filed ?? [],
    remaining: v.remaining ?? [],
    release: v.rel ?? null,
    branch: v.branch,
  };
  const text = JSON.stringify(result, null, 2);
  const old = await ctx.shared.read(path);
  if (old?.content !== text) await ctx.shared.write(path, text, old ? { version: old.version } : undefined);
  ctx.variables.reported = `${path}@${ctx.visit}`;
}
