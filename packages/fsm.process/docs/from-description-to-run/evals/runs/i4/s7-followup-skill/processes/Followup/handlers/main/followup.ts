// Followup's handlers: the scope form, one Lane per repository (fixed keys), and the gathering
// of the lanes' results from the run's shared data.
type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  previousReason?: string;
  files: { write(p: string, c: string): Promise<void> };
  shared: { read(p: string): Promise<Shared | undefined> };
  form(id: string, overrides?: { message?: string; default?: Record<string, unknown> }): unknown;
  spawn(key: string, r: { process: string; parameters?: Record<string, unknown> }): unknown;
};
const SESSION_BRANCH = "claude/followup";
const slug = (repo: string) => repo.replace(/[^A-Za-z0-9]+/g, "-");

export function Scope(ctx: Ctx) {
  const ask = "Which follow-up issues should this session resolve? Give a root ticket whose comments link them, or a list of owner/repo#n references.";
  ctx.form("scope", ctx.previousReason ? { message: `${ctx.previousReason} ${ask}`, default: ctx.variables.scope } : undefined);
}

export function Lanes(ctx: Ctx) {
  const lanes: any[] = ctx.variables.lanes ?? [];
  const prepared: any[] = ctx.variables.prepared ?? [];
  const keys: string[] = [];
  lanes.forEach((lane) => {
    const prep = prepared.find((p) => p.repo === lane.repo) ?? {};
    const key = `lane-${slug(lane.repo)}`;
    keys.push(key);
    ctx.spawn(key, {
      process: "Lane",
      parameters: {
        repo: lane.repo,
        issues: lane.issues ?? [],
        checkout: prep.checkout ?? "",
        branch: ctx.variables.branch ?? SESSION_BRANCH,
        mechanics: prep.mechanics ?? {},
        deferredBugs: prep.deferredBugs ?? [],
        tracker: ctx.variables.tracker,
        docs: ctx.variables.docs,
        briefs: ctx.variables.briefs,
      },
    });
  });
  ctx.variables.pending = keys;
}

export async function Collate(ctx: Ctx) {
  const lanes: any[] = ctx.variables.lanes ?? [];
  const results: any[] = [];
  for (const lane of lanes) {
    const s = await ctx.shared.read(`lanes/${slug(lane.repo)}.json`);
    results.push(s ? JSON.parse(s.content) : { repo: lane.repo, merged: [], waiting: [], released: false, notStarted: [], missing: true });
  }
  await ctx.files.write("results.json", JSON.stringify(results, null, 2));
  ctx.variables.results = results;
}
