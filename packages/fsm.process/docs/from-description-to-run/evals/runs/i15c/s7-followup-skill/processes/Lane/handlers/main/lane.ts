// Lane's handler: its last state writes the lane's result to the shared data (a child gives its parent only how it ended).
type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  shared: { read(p: string): Promise<Shared | undefined>; write(p: string, c: string, o?: { version?: string }): Promise<string> };
};
const parse = (v: unknown) => (typeof v === "string" && "[{".includes(v.trim().charAt(0)) ? JSON.parse(v) : v);

export async function Report(ctx: Ctx) {
  const v = ctx.variables;
  // Reached with kind issue only from a hold on an issue (the release comes with kind release): the lane is blocked.
  const status = v.kind === "issue" ? "blocked" : "finished";
  const issues: any[] = v.issues ?? [];
  const position = Number(v.position ?? 0);
  const waiting = parse(v.waiting);
  const result = {
    repo: v.repo,
    round: v.round,
    branch: v.branch,
    status,
    rows: v.rows ?? [],
    waiting: waiting ? [waiting] : [],
    release: parse(v.releaseResult) ?? null,
    remaining: status === "blocked" ? issues.slice(position + 1) : [],
    filed: v.filedAll ?? [],
  };
  const path = `lanes/${String(v.repo).replace("/", "__")}-r${v.round}.json`; // no leading / in ctx.shared
  const old = await ctx.shared.read(path);
  const text = JSON.stringify(result, null, 2);
  if (old?.content !== text) await ctx.shared.write(path, text, old ? { version: old.version } : undefined);
  v.laneStatus = status;
}
