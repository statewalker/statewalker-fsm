type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  shared: { read(p: string): Promise<Shared | undefined>; write(p: string, c: string, o?: { version?: string }): Promise<string> };
  form(id: string, overrides?: { message?: string; default?: Record<string, unknown> }): unknown;
};
const slug = (repo: string) => repo.replace(/[^a-zA-Z0-9]+/g, "-");
const put = async (ctx: Ctx, path: string, text: string) => {
  const old = await ctx.shared.read(path);
  if (old?.content !== text) await ctx.shared.write(path, text, old ? { version: old.version } : undefined);
};

export function GoOn(ctx: Ctx) {
  const m: string[] = ctx.variables.lowerMissing ?? [];
  ctx.form("goOn", { message: `${m.join(", ")} (a lower layer) did not release. Release ${ctx.variables.repo} anyway?` });
}

export function BranchAsk(ctx: Ctx) {
  const held = ctx.variables.held ?? {};
  ctx.form("branch", {
    message: ctx.variables.note || `${held.target} is left open on ${ctx.variables.branch} (${held.why}). Which branch should the rest of ${ctx.variables.repo}'s lane use?`,
  });
}

export async function Report(ctx: Ctx) {
  const v = ctx.variables;
  const merged: any[] = v.merged ?? [];
  const waiting: any[] = v.waiting ?? [];
  const rest: string[] = v.restSetAside ?? [];
  const issues = (v.issues ?? []).map((i: { ref: string }) => {
    const m = merged.find((x) => x.ref === i.ref);
    if (m) return { ref: i.ref, status: "merged", pr: m.pr, sha: m.sha, fixed: m.fixed, filed: m.filed };
    const w = waiting.find((x) => x.target === i.ref);
    if (w) return { ref: i.ref, status: "waiting", comment: w.comment };
    return { ref: i.ref, status: rest.includes(i.ref) ? "setAside" : "not reached" };
  });
  const status = v.releaseStatus ?? "not reached";
  const relWait = waiting.find((x) => !issues.some((i: any) => i.ref === x.target));
  const release = { status, ...(v.releaseInfo?.versions ? { versions: v.releaseInfo.versions } : {}), ...(v.releaseInfo?.steps ? { steps: v.releaseInfo.steps } : relWait ? { steps: relWait.comment } : {}) };
  const laneStatus = issues.every((i: any) => i.status === "merged") && status === "released" ? "done" : "waiting";
  await put(ctx, `lanes/${slug(v.repo)}.json`, JSON.stringify({ repo: v.repo, status: laneStatus, issues, release }, null, 2));
  await put(ctx, `done/${slug(v.repo)}--${status === "released" ? "released" : slug(status)}.json`, JSON.stringify({ status }));
  v.laneStatus = laneStatus;
  v.reported = `${slug(v.repo)}@${ctx.visit}`;
}
