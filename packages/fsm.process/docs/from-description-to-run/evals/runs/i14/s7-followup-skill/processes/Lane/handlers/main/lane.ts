// Lane's handler: Wrap writes the lane's result to the shared data (the parent reads lanes/<key>.json)
// on every end, a failure included. Every other state is an agent state or a decision.
type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  shared: { read(p: string): Promise<Shared | undefined>; write(p: string, c: string, o?: { version?: string }): Promise<string> };
};

export async function Wrap(ctx: Ctx) {
  const v = ctx.variables;
  const status = v.laneEnd === "done" || v.laneEnd === "blocked" ? v.laneEnd : "broke";
  const issues: any[] = v.issues ?? [];
  const position: number = v.position ?? 0;
  const blocked = status === "blocked";
  const waiting: string[] = [...(v.waitingLines ?? [])];
  if (status === "broke") {
    const at = v.current?.ref && position < issues.length ? v.current.ref : "the release";
    waiting.push(`Waiting on human: the ${v.repo} lane stopped at ${at}: ${v.brokeReason ?? "an agent failed or timed out"}; check its pull request and restart the lane`);
  }
  const rest = blocked ? issues.slice(position + 1) : status === "broke" ? issues.slice(position) : [];
  const result = {
    key: v.key, repo: v.repo, branch: v.branch, status,
    merged: v.mergedList ?? [],
    held: blocked ? { issue: v.current?.ref, pr: v.target?.pr } : undefined,
    release: v.release ?? (status === "done" ? undefined : { status: "none" }),
    filed: v.filedList ?? [],
    waiting,
    remaining: rest.map((i) => i.ref),
    remainingIssues: rest,
  };
  const path = `lanes/${v.key}.json`;
  const old = await ctx.shared.read(path);
  const text = JSON.stringify(result, null, 2);
  if (old?.content !== text) await ctx.shared.write(path, text, old ? { version: old.version } : undefined);
  v.result = result;
}
