// Lane's handlers: the branch form, and the two code states that share the lane's result
// (shared/lanes/<slug>.json) and mark it released for the lanes of higher layers.
type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  shared: { read(p: string): Promise<Shared | undefined>; write(p: string, c: string, o?: { version?: string }): Promise<string> };
  form(id: string, o?: { message?: string; default?: Record<string, unknown> }): unknown;
};

async function put(ctx: Ctx, path: string, text: string) {
  const old = await ctx.shared.read(path);
  if (old?.content !== text) await ctx.shared.write(path, text, old ? { version: old.version } : undefined);
}

export function NewBranch(ctx: Ctx) {
  const v = ctx.variables;
  const rest = (v.issues ?? []).slice(v.position ?? 0).map((i: { ref: string }) => i.ref).join(", ");
  const pr = v.handback?.pr ?? v.hb?.pr ?? "A pull request";
  const base = `${pr} stays open on ${v.branch}, which blocks that branch. Which branch should the rest of this lane (${rest}) use?`;
  ctx.form("branch", { message: v.note ? `${v.note} ${base}` : base });
}

export async function Report(ctx: Ctx) {
  const v = ctx.variables;
  const result = {
    repo: v.repo,
    status: (v.waiting ?? []).length ? "waiting" : "done",
    rows: v.rows ?? [],
    waiting: v.waiting ?? [],
    fixedFindings: v.fixedFindings ?? [],
    filed: v.filedAll ?? [],
    release: v.releaseResult ?? null,
  };
  await put(ctx, `lanes/${v.slug}.json`, JSON.stringify(result, null, 2));
  await put(ctx, `released/${v.slug}.json`, JSON.stringify({ repo: v.repo, release: result.release }));
  ctx.variables.result = result;
}

export async function LaneFailed(ctx: Ctx) {
  const v = ctx.variables;
  const at = (v.issues ?? [])[v.position ?? 0]?.ref ?? "the end of the lane";
  const result = {
    repo: v.repo,
    status: "failed",
    rows: v.rows ?? [],
    waiting: [
      ...(v.waiting ?? []),
      { ref: v.repo, steps: `the lane failed (preparing, or at ${at}): read the run's history, then finish the lane's remaining issues by hand` },
    ],
    fixedFindings: v.fixedFindings ?? [],
    filed: v.filedAll ?? [],
    release: null,
  };
  await put(ctx, `lanes/${v.slug}.json`, JSON.stringify(result, null, 2));
  await put(ctx, `released/${v.slug}.json`, JSON.stringify({ repo: v.repo, release: null, failed: true }));
  ctx.variables.result = result;
}
