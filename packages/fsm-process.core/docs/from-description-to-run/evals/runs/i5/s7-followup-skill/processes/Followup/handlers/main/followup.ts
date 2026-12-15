type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  previousReason?: string;
  files: { read(p: string): Promise<string | undefined>; write(p: string, c: string): Promise<void> };
  shared: { read(p: string): Promise<Shared | undefined> };
  form(id: string, o?: { message?: string; default?: Record<string, unknown> }): unknown;
  spawn(key: string, r: { process: string; parameters?: Record<string, unknown> }): unknown;
};

const ASK =
  "Which follow-up issues? Name the root ticket (owner/repo#n) whose comments link them, or list owner/repo#n references, one per line.";
const BRANCH = "claude/followup";

export function Scope(ctx: Ctx) {
  ctx.form("scope", {
    default: ctx.variables.scope,
    message: ctx.previousReason ? `${ctx.previousReason}\n\n${ASK}` : ASK,
  });
}

// One lane per repository, all at once, under a fixed key per repository.
export function Lanes(ctx: Ctx) {
  const lanes: any[] = ctx.variables.lanes ?? [];
  const repos: any[] = ctx.variables.repos ?? [];
  const keys: string[] = [];
  for (const lane of lanes) {
    const repo = repos.find((r) => r.repo === lane.repo) ?? {};
    const key = `lane-${lane.slug}`;
    keys.push(key);
    ctx.spawn(key, {
      process: "Lane",
      parameters: {
        repo: lane.repo,
        slug: lane.slug,
        checkout: repo.checkout ?? `${ctx.variables.workspace}/checkouts/${lane.slug}`,
        issues: lane.issues,
        release: repo.release ?? {},
        deferredBugs: repo.deferredBugs ?? [],
        branch: ctx.variables.branch ?? BRANCH,
        workspace: ctx.variables.workspace,
        tracker: ctx.variables.tracker,
        remotes: ctx.variables.remotes,
      },
    });
  }
  ctx.variables.pending = keys;
}

// The lanes' results, from the shared data, into one table; a lane with no result failed.
export async function Gather(ctx: Ctx) {
  const keys: string[] = ctx.variables.pending ?? [];
  const lanes: unknown[] = [];
  const failedLanes: string[] = [];
  for (const key of keys) {
    const slug = key.replace(/^lane-/, "");
    const rec = await ctx.shared.read(`lanes/${slug}.json`);
    if (rec) lanes.push(JSON.parse(rec.content));
    else failedLanes.push(slug);
  }
  await ctx.files.write("progress.json", JSON.stringify({ lanes, failedLanes, setAside: ctx.variables.setAside ?? [] }, null, 2));
}
