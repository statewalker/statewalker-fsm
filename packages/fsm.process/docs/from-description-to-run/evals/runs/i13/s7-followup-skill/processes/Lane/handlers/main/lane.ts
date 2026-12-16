// Lane's handlers. Report is the lane's last state: its result goes to the run's shared data
// (lanes/<key>.json for the coordinator, released/<owner>-<repo>.json for the lanes waiting on it),
// written on every end, a failure included, so no lane waits forever on a lower layer.
type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  shared: { read(p: string): Promise<Shared | undefined>; write(p: string, c: string, o?: { version?: string }): Promise<string> };
};

async function share(ctx: Ctx, path: string, text: string) {
  const old = await ctx.shared.read(path);
  if (old?.content !== text) await ctx.shared.write(path, text, old ? { version: old.version } : undefined);
}

export async function Report(ctx: Ctx) {
  const v = ctx.variables;
  const remaining = v.remaining ?? [];   // whole issues: a later round starts its lane from them
  const openPr = v.laneEnd === "blocked" && v.prHead ? `${v.repo}#${v.prHead.pr}` : "";
  const result = {
    key: v.key, repo: v.repo, layer: v.layer, branch: v.branch, waitFor: v.waitFor ?? [], end: v.laneEnd || "broken",
    issues: v.done ?? [], remaining, openPr, release: v.release ?? { status: "none" },
    waiting: v.waiting ?? [], fixed: v.fixed ?? [], filed: v.filed ?? [],
  };
  const lanePath = `lanes/${v.key}.json`;
  const releasedPath = `released/${String(v.repo).replace("/", "-")}.json`;
  await share(ctx, lanePath, JSON.stringify(result, null, 2));
  await share(ctx, releasedPath, JSON.stringify({ repo: v.repo, release: result.release, end: result.end }, null, 2));
  v.reported = [lanePath, releasedPath];
}
