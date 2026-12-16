// Followup's handlers: Lanes spawns one Lane per repository (round 2+: the lanes continuing on a
// new branch), Gather reads every lane's shared result, AskBranch opens the branch form.
type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  shared: { read(p: string): Promise<Shared | undefined> };
  form(id: string, overrides?: { message?: string; default?: Record<string, unknown> }): unknown;
  spawn(key: string, r: { process: string; parameters?: Record<string, unknown> }): unknown;
};
type Issue = { ref: string };

const slug = (repo: string) => repo.replace(/[^\w.-]+/g, "-");

export function Lanes(ctx: Ctx) {
  const v = ctx.variables;
  const first = (v.laneList ?? []).map((l: any) => ({ repo: l.repo, issues: l.issues, notes: l.notes ?? "", branch: v.branch }));
  const list: any[] = ctx.visit > 1 && Array.isArray(v.rerun) ? v.rerun : first;
  const keys = list.map((l) => `lane-${slug(l.repo)}-r${ctx.visit}`);
  list.forEach((l, i) =>
    ctx.spawn(keys[i], {
      process: "Lane",
      parameters: {
        repo: l.repo, issues: l.issues, notes: l.notes ?? "", branch: l.branch,
        docs: v.docs, tracker: v.tracker, repos: v.repos,
        ...(l.previous ? { previous: l.previous } : {}),
      },
    }),
  );
  ctx.variables.pending = keys;
}

export async function Gather(ctx: Ctx) {
  const results: any[] = [];
  for (const lane of ctx.variables.laneList ?? []) {
    const s = await ctx.shared.read(`lanes/${slug(lane.repo)}.json`);
    results.push(
      s ? JSON.parse(s.content) : {
        repo: lane.repo, end: "failed", merged: [], fixed: [], filed: [], release: null, branch: ctx.variables.branch,
        waiting: [`${lane.repo}: the lane failed before reporting; look at its run`], remaining: lane.issues,
      },
    );
  }
  ctx.variables.laneResults = results;
  ctx.variables.blockedRepos = results.filter((r) => r.end === "blocked").map((r) => r.repo);
}

export function AskBranch(ctx: Ctx) {
  const results: any[] = ctx.variables.laneResults ?? [];
  const lines = (ctx.variables.blockedRepos ?? []).map((repo: string) => {
    const r = results.find((x) => x.repo === repo);
    const rest = (r?.remaining ?? []).map((i: Issue) => i.ref).join(", ") || "none";
    return `- ${repo} (branch ${r?.branch}; open: ${(r?.waiting ?? []).join(" | ")}; remaining issues: ${rest})`;
  });
  const message = [
    "A pull request left open blocks the branch of these lanes. Give another branch name for each, one line per repository (owner/repo: branch), to start the rest of its lane; decline to leave them waiting on you.",
    ...lines,
    ctx.variables.branchNote ?? "",
  ].filter(Boolean).join("\n");
  ctx.form("branches", { message });
}
