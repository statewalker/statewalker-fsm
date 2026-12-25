type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  files: { write(p: string, c: string): Promise<void> };
  shared: { read(p: string): Promise<Shared | undefined> };
  spawn(key: string, r: { process: string; parameters?: Record<string, unknown> }): unknown;
};
type LaneT = { repo: string; layer: number; issues: unknown[] };
const slug = (repo: string) => repo.replace(/[^a-zA-Z0-9]+/g, "-");

export function RunLanes(ctx: Ctx) {
  const lanes: LaneT[] = ctx.variables.laneList ?? [];
  const keys = lanes.map((_, i) => `lane-${i + 1}`);
  lanes.forEach((l, i) =>
    ctx.spawn(keys[i], {
      process: "Lane",
      parameters: {
        repo: l.repo,
        world: ctx.variables.world,
        branch: ctx.variables.branch,
        layer: l.layer,
        issues: l.issues,
        after: lanes.filter((o) => o.layer < l.layer).map((o) => o.repo),
      },
    }),
  );
  ctx.variables.pending = keys;
}

export async function Gather(ctx: Ctx) {
  const lanes: LaneT[] = ctx.variables.laneList ?? [];
  const out = [];
  for (const l of lanes) {
    const s = await ctx.shared.read(`lanes/${slug(l.repo)}.json`);
    out.push(s ? JSON.parse(s.content) : { repo: l.repo, missing: true, status: "waiting", issues: [], why: "the lane ended without its result" });
  }
  await ctx.files.write("results.json", JSON.stringify({ lanes: out, setAside: ctx.variables.setAsideList ?? [] }, null, 2));
  ctx.variables.gatheredAt = `results@${ctx.visit}`;
}
