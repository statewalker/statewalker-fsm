// Lane's handlers: AskBranch opens the form (with why it is asked again); Report writes the lane's
// results to the run's shared data, where Followup's Gather reads them.
type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  shared: { read(p: string): Promise<Shared | undefined>; write(p: string, c: string, o?: { version?: string }): Promise<string> };
  form(id: string, overrides?: { message?: string; default?: Record<string, unknown> }): unknown;
};

export function AskBranch(ctx: Ctx) {
  const blocked: string[] = ctx.variables.blockedBranches ?? [];
  const note: string = ctx.variables.askNote ?? "";
  ctx.form("branch", {
    message: `${ctx.variables.repo}: a pull request left open blocks ${blocked.join(", ")}. Which branch should the rest of this lane use?${note ? ` ${note}` : ""}`,
  });
}

export async function Report(ctx: Ctx) {
  const repo: string = ctx.variables.repo;
  const path = `lanes/${repo.replace(/[^A-Za-z0-9_.-]+/g, "-")}.json`;
  const text = JSON.stringify(
    { repo, ledger: ctx.variables.ledger ?? [], release: ctx.variables.release ?? null, waiting: ctx.variables.waiting ?? [] },
    null, 2,
  );
  const old = await ctx.shared.read(path);
  if (old?.content !== text) await ctx.shared.write(path, text, old ? { version: old.version } : undefined);
  ctx.variables.published = `${path}@${ctx.visit}`;
}
