type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  files: { read(p: string): Promise<string | undefined> };
  shared: { read(p: string): Promise<Shared | undefined>; write(p: string, c: string, o?: { version?: string }): Promise<string> };
};

// The gate's record for the pull request's owner (the issue, or the lane's release).
export async function Record(ctx: Ctx) {
  const v = ctx.variables;
  const record = {
    pr: v.pr,
    decision: v.decision ?? "none",
    cleared: !!v.cleared,
    passes: v.pass ?? 1,
    headSha: v.headSha,
    reason: v.cleared ? undefined : (v.holdWhy ?? "A gate agent failed; the pull request needs a human review."),
    fixes: v.cleared ? [...(v.fixedAll ?? [])] : (v.fixes ?? []),
    verdict: (await ctx.files.read("verdict.md")) ?? "",
  };
  const path = `gate/${v.recordKey}.json`;
  const old = await ctx.shared.read(path);
  await ctx.shared.write(path, JSON.stringify(record, null, 2), old ? { version: old.version } : undefined);
  ctx.variables.recorded = `${path}@${ctx.visit}`;
}
