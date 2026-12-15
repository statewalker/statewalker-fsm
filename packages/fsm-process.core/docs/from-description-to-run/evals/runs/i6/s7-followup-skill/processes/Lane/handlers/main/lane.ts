// Lane's handlers: the branch form (naming what blocks the branch), and the lane's summary,
// written to the run's shared data for the parent.
type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  previousReason?: string;
  shared: { read(p: string): Promise<Shared | undefined>; write(p: string, c: string, o?: { version?: string }): Promise<string> };
  form(id: string, o?: { message?: string; default?: Record<string, unknown> }): unknown;
};
const slug = (repo: string) => repo.replace(/[^a-zA-Z0-9]+/g, "-");

export function AskBranch(ctx: Ctx) {
  const v = ctx.variables;
  const blocked: string[] = v.blockedBranches ?? [];
  const open = Object.entries(v.settled ?? {})
    .filter(([, s]: [string, any]) => s.prOpen)
    .map(([ref, s]: [string, any]) => `${ref} (${s.pr})`)
    .join(", ");
  const remaining = (v.issues ?? []).filter((i: any) => !(v.settled ?? {})[i.ref]).map((i: any) => i.ref).join(", ");
  const why = ctx.previousReason ? `${ctx.previousReason}\n\n` : "";
  ctx.form("branch", {
    message: `${why}${v.repo}: the open pull request ${open} blocks branch ${blocked.join(", ")}. Give another branch name to continue ${remaining}, or decline to stop this lane.`,
  });
}

export async function Report(ctx: Ctx) {
  const v = ctx.variables;
  const repo: string = v.repo;
  const settled: Record<string, any> = v.settled ?? {};
  const issues: any[] = v.issues ?? [];
  const releaseRef = `${repo} release`;
  const waiting: { ref: string; steps: string }[] = [];
  let status: string;
  if (!v.releaseMechanics) {
    status = "notPrepared";
    waiting.push({ ref: repo, steps: `The repository could not be prepared (clone or PUBLISHING.md missing): attach and clone ${repo}, then restart its lane for ${issues.map((i) => i.ref).join(", ")}.` });
  } else if (v.stopped) status = "stopped";
  else if (settled[releaseRef]) status = settled[releaseRef].status;
  else status = Object.values(settled).some((s: any) => s.status === "merged") ? "waitingOnHuman" : "nothingToRelease";
  const items = issues.map((i) => {
    const s = settled[i.ref];
    return { ref: i.ref, status: s?.status ?? (v.releaseMechanics ? "set aside: lane stopped" : "set aside: not prepared"), pr: s?.pr, fixed: s?.fixed ?? [] };
  });
  if (settled[releaseRef]) items.push({ ref: releaseRef, status: settled[releaseRef].status, pr: settled[releaseRef].pr, fixed: [] });
  for (const [ref, s] of Object.entries(settled)) if (s.steps && s.status !== "released" && s.status !== "merged") waiting.push({ ref, steps: s.steps });
  if (v.stopped) {
    const rest = items.filter((i) => i.status === "set aside: lane stopped").map((i) => i.ref);
    if (rest.length) waiting.push({ ref: rest.join(", "), steps: `No branch was given after the open pull request blocked ${(v.blockedBranches ?? []).join(", ")}: name a branch to resume ${repo}'s lane.` });
  }
  const summary = { repo, status, items, filed: v.allFiled ?? [], waiting, deferredBugs: v.deferredBugs ?? [] };
  const path = `lanes/${slug(repo)}.json`;
  const text = JSON.stringify(summary, null, 2);
  const old = await ctx.shared.read(path);
  if (old?.content !== text) await ctx.shared.write(path, text, old ? { version: old.version } : undefined);
  ctx.variables.laneStatus = status;
}
