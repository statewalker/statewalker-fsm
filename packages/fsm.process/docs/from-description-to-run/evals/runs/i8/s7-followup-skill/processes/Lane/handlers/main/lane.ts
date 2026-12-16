type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  shared: { read(p: string): Promise<Shared | undefined>; write(p: string, c: string, o?: { version?: string }): Promise<string> };
  form(id: string, overrides?: { message?: string; default?: Record<string, unknown> }): unknown;
};
type Result = { ref: string; item: string; status: string; steps?: string };

export function AskBranch(ctx: Ctx) {
  const v = ctx.variables;
  const blocked = v.laneBranch ?? v.branch;
  const rest = (v.issues ?? []).slice(v.position ?? 0).map((i: { ref: string }) => i.ref).join(", ");
  const note = v.branchNote ? `${v.branchNote} ` : "";
  ctx.form("branch", { message: `${note}An open pull request blocks ${blocked} in ${v.repo}. Name another branch for the rest of the lane (${rest}), or decline to leave them waiting.` });
}

export function Stuck(ctx: Ctx) {
  const cur = ctx.variables.current ?? {};
  ctx.variables.stuckNote = `The lane could not finish ${cur.ref}: a step failed (see the run); its pull request, if any, is left open. Finish it by hand or restart the lane on another branch.`;
}

// Finish: the lane's result to the shared data, for the session's hand-off.
export async function Finish(ctx: Ctx) {
  const v = ctx.variables;
  const results: Result[] = v.results ?? [];
  const blocked = v.laneBranch ?? v.branch;
  const notStarted = (v.issues ?? []).slice(v.position ?? 0).map((i: { ref: string; title?: string }) => ({
    ref: i.ref, title: i.title, item: "issue", status: "notStarted",
    steps: `Not started: an open pull request blocks ${blocked}; name another branch for the rest of ${v.repo}.`,
  }));
  const all = [...results, ...notStarted];
  const waiting = all.filter((r) => r.status === "waiting" || r.status === "notStarted").map((r) => ({ ref: r.ref, steps: r.steps ?? "" }));
  const ver = results.find((r) => r.item === "versionPr");
  const release = v.releaseResult && ver ? { status: v.releaseResult.status, versions: v.releaseResult.versions ?? [] } : { status: ver ? ver.status : "none" };
  const issues = all.filter((r) => r.item === "issue");
  const path = `lanes/${String(v.repo).replace(/[^A-Za-z0-9]+/g, "-")}.json`;
  const text = JSON.stringify({ repo: v.repo, results: issues, waiting, release }, null, 2);
  const old = await ctx.shared.read(path);
  if (old?.content !== text) await ctx.shared.write(path, text, old ? { version: old.version } : undefined);
  v.handedBackAt = `${path}@${ctx.visit}`;
}
