// Followup's handlers. Lanes starts one Lane per repository at once (lower layers named in each
// upper lane's waitFor); Aggregate reads each lane's shared result into one summary.
type Shared = { content: string; version: string };
type Lane = { repo: string; slug: string; layer: number; issues: unknown[] };
type Ctx = {
  variables: Record<string, any>;
  shared: { read(p: string): Promise<Shared | undefined> };
  spawn(key: string, r: { process: string; parameters?: Record<string, unknown> }): unknown;
};

export function Lanes(ctx: Ctx) {
  const lanes: Lane[] = ctx.variables.laneList ?? [];
  const keys: string[] = [];
  for (const lane of lanes) {
    const key = `lane-${lane.slug}`;
    keys.push(key);
    ctx.spawn(key, {
      process: "Lane",
      parameters: {
        repo: lane.repo,
        slug: lane.slug,
        layer: Number(lane.layer),
        issues: lane.issues,
        waitFor: lanes.filter((l) => Number(l.layer) < Number(lane.layer)).map((l) => l.slug),
        workspace: ctx.variables.workspace,
        branch: ctx.variables.branch,
      },
    });
  }
  ctx.variables.pending = keys;
}

export async function Aggregate(ctx: Ctx) {
  const lanes: Lane[] = ctx.variables.laneList ?? [];
  const rows: unknown[] = [];
  const fixedFindings: unknown[] = [];
  const filed: unknown[] = [];
  const waiting: string[] = [];
  const releases: unknown[] = [];
  for (const lane of lanes) {
    const s = await ctx.shared.read(`lanes/${lane.slug}.json`);
    const r = s ? JSON.parse(s.content) : { status: "missing", waiting: [{ ref: lane.repo, steps: "the lane wrote no result" }] };
    rows.push(...(r.rows ?? []));
    fixedFindings.push(...(r.fixedFindings ?? []));
    filed.push(...(r.filed ?? []));
    releases.push({ repo: lane.repo, status: r.status, release: r.release ?? null });
    for (const w of r.waiting ?? []) waiting.push(`${waiting.length + 1}. ${w.ref}: ${w.steps}`);
  }
  ctx.variables.summary = { rows, fixedFindings, filed, releases, waiting, setAside: ctx.variables.setAside ?? [] };
}
