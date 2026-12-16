// Lane's handlers: ask for another branch, and write the lane's result to the run's shared data.
type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  shared: { read(p: string): Promise<Shared | undefined>; write(p: string, c: string, o?: { version?: string }): Promise<string> };
  form(id: string, overrides?: { message?: string; default?: Record<string, unknown> }): unknown;
};

export function AskBranch(ctx: Ctx) {
  const v = ctx.variables;
  const open = (v.blockedBranches ?? []).join(", ");
  const rest = (v.issues ?? []).slice(v.position ?? 0).map((i: { ref: string }) => i.ref).join(", ");
  const base = `${v.repo}: a pull request is left open on ${open}. Which branch should the rest of the lane (${rest}) use?`;
  ctx.form("branch", { message: v.note ? `${v.note} ${base}` : base });
}

export async function Report(ctx: Ctx) {
  const v = ctx.variables;
  const results: Record<string, unknown> = v.results ?? {};
  const issues = (v.issues ?? []).map((i: { ref: string }) => results[i.ref] ?? { ref: i.ref, status: "notStarted" });
  const body = JSON.stringify({ repo: v.repo, layer: v.layer, checkout: v.checkout, stopped: Boolean(v.stopped), issues,
    version: v.versionResult ?? { status: "none" } }, null, 2);
  const path = `lanes/${String(v.repo).replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.json`;
  const old = await ctx.shared.read(path);
  if (old?.content !== body) await ctx.shared.write(path, body, old ? { version: old.version } : undefined);
  v.reported = path;
}
