// Lane's handler: its last state writes the result and the release fact to the run's shared data.
type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  shared: { read(p: string): Promise<Shared | undefined>; write(p: string, c: string, o?: { version?: string }): Promise<string> };
};

async function put(ctx: Ctx, path: string, text: string) {
  const old = await ctx.shared.read(path); // read first: an existing file is overwritten only with its current version
  if (old?.content !== text) await ctx.shared.write(path, text, old ? { version: old.version } : undefined);
}

export async function Report(ctx: Ctx) {
  const v = ctx.variables;
  const issues: any[] = v.issues ?? [];
  const position = Number(v.position ?? 0);
  const parkedOnIssue = !v.stopped && v.parked && v.subject?.kind === "issue";
  const released = !v.stopped && v.releaseResult?.status === "released";
  const status = v.stopped ? "notDone" : released ? "released" : "waiting";
  // The issue parked keeps its open pull request; the issues after it are left. A stopped lane leaves its current issue too.
  const remaining = v.stopped ? issues.slice(position) : parkedOnIssue ? issues.slice(position + 1) : [];
  const result = {
    repo: v.repo, slug: v.slug, round: v.round, branch: v.branch, status,
    merged: v.merged ?? [], waiting: v.waiting ?? [], remaining, filed: v.filed ?? [],
    blocked: Boolean(parkedOnIssue), openPr: parkedOnIssue ? v.pr : undefined, parkedRef: parkedOnIssue ? v.subject.ref : undefined,
    release: v.releaseResult ?? null, stopped: v.stopped ?? null,
  };
  await put(ctx, `lanes/${v.slug}-r${v.round}.json`, JSON.stringify(result, null, 2));
  await put(ctx, `released/${v.slug}--r${v.round}--${released ? "ok" : "failed"}.json`, JSON.stringify({ repo: v.repo, status }));
  v.reported = `lanes/${v.slug}-r${v.round}.json`;
}
