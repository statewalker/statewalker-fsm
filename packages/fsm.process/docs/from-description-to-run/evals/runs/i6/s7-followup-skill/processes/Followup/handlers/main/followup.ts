// Followup's handlers: the human's form, one Lane per repository (all at once, in layer order),
// and reading each lane's summary back from the shared data.
type Shared = { content: string; version: string };
type Lane = { repo: string; layer?: number; issues: unknown[] };
type Ctx = {
  variables: Record<string, any>;
  shared: { read(p: string): Promise<Shared | undefined> };
  form(id: string, o?: { message?: string; default?: Record<string, unknown> }): unknown;
  spawn(key: string, r: { process: string; parameters?: Record<string, unknown> }): unknown;
};
const slug = (repo: string) => repo.replace(/[^a-zA-Z0-9]+/g, "-");

export function Name(ctx: Ctx) {
  ctx.form("request");
}

export function Lanes(ctx: Ctx) {
  const v = ctx.variables;
  const lanes: Lane[] = (v.lanes ?? []).filter((l: Lane) => l.issues?.length);
  const keys = lanes.map((l) => `lane-${slug(l.repo)}`);
  lanes.forEach((l, i) =>
    ctx.spawn(keys[i], {
      process: "Lane",
      parameters: {
        repo: l.repo, layer: l.layer ?? 0, issues: l.issues, branch: v.branch ?? "claude/followup",
        tracker: v.tracker, reposDir: v.reposDir, registry: v.registry, docsDir: v.docsDir,
      },
    }),
  );
  ctx.variables.pending = keys;
}

export async function Collate(ctx: Ctx) {
  const lanes: Lane[] = (ctx.variables.lanes ?? []).filter((l: Lane) => l.issues?.length);
  const results = [];
  for (const l of lanes) {
    const s = await ctx.shared.read(`lanes/${slug(l.repo)}.json`);
    results.push(s ? JSON.parse(s.content) : { repo: l.repo, status: "noSummary", items: [], filed: [], waiting: [{ ref: l.repo, steps: "The lane ended without a summary: check its run." }] });
  }
  ctx.variables.laneResults = results;
}
