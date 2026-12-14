// Lane's handlers: the branch form and the lane's result written to the run's shared data.
type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  previousReason?: string;
  shared: { read(p: string): Promise<Shared | undefined>; write(p: string, c: string, o?: { version?: string }): Promise<string> };
  form(id: string, overrides?: { message?: string; default?: Record<string, unknown> }): unknown;
};
const slug = (repo: string) => repo.replace(/[^A-Za-z0-9]+/g, "-");

export function AskBranch(ctx: Ctx) {
  const held = ctx.variables.held ?? {};
  const left: string[] = ctx.variables.left ?? [];
  const base = `${held.ref ?? "A pull request"} is waiting on a human (${held.reason ?? "see its issue"}), and its pull request stays open on branch ${ctx.variables.branch}. Which branch should the rest of the lane (${left.join(", ")}) use?`;
  ctx.form("branch", { message: ctx.previousReason ? `${ctx.previousReason} ${base}` : base });
}

export async function Report(ctx: Ctx) {
  const done: any[] = ctx.variables.done ?? [];
  const issues: any[] = ctx.variables.issues ?? [];
  const seen = new Set(done.map((x) => x.ref));
  const result = {
    repo: ctx.variables.repo,
    merged: done.filter((x) => x.status === "merged").map((x) => ({ ref: x.ref, pr: x.pr })),
    waiting: done.filter((x) => x.status === "waiting").map((x) => ({ ref: x.ref, pr: x.pr, reason: x.reason, steps: x.steps })),
    released: ctx.variables.published?.status === "released",
    versions: ctx.variables.published?.versions ?? [],
    notStarted: issues.filter((i) => !seen.has(i.ref)).map((i) => i.ref),
  };
  const path = `lanes/${slug(String(ctx.variables.repo))}.json`;
  const text = JSON.stringify(result, null, 2);
  const old = await ctx.shared.read(path);
  if (old?.content !== text) await ctx.shared.write(path, text, old ? { version: old.version } : undefined);
  ctx.variables.laneResult = result;
}
