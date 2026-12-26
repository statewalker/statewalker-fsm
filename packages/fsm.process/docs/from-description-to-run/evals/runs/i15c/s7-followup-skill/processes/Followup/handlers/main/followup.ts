// Followup's handlers: the lanes start at once, a code state gathers their results, the human's step opens its form.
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

const json = (t: string | undefined, d: any) => {
  try {
    return t ? JSON.parse(t) : d;
  } catch {
    return d;
  }
};
const slug = (repo: string) => repo.replace("/", "__");

// One lane per repository, all at once, under a fixed key per lane and round. Round 1 takes lanes.json; a later
// round takes the blocked lanes' remaining issues on the branch the human gave.
export async function Lanes(ctx: Ctx) {
  const round = ctx.visit;
  const lanes: any[] = json(await ctx.files.read("lanes.json"), []);
  const repos: any[] = json(await ctx.files.read("repos.json"), []);
  const work =
    round === 1
      ? lanes.map((l) => ({ repo: l.repo, issues: l.issues, branch: ctx.variables.branch }))
      : (ctx.variables.blockedLanes ?? []).map((b: any) => ({ repo: b.repo, issues: b.remaining, branch: ctx.variables.newBranch }));
  const keys: string[] = [];
  work.forEach((w: any, i: number) => {
    const r = repos.find((x) => x.repo === w.repo) ?? {};
    const key = `lane-${i + 1}-r${round}`;
    keys.push(key);
    ctx.spawn(key, {
      process: "Lane",
      parameters: {
        repo: w.repo, origin: r.origin, issues: w.issues, branch: w.branch, round,
        docsDir: ctx.variables.docsDir, deferredBugs: r.deferredBugs ?? [], release: r.release ?? {},
      },
    });
  });
  ctx.variables.pending = keys;
  // Every lane result of every round so far: set from this round's list, never appended (handlers rerun).
  const earlier = (ctx.variables.spawned ?? []).filter((s: any) => s.round < round);
  ctx.variables.spawned = [...earlier, ...work.map((w: any) => ({ repo: w.repo, round }))];
}

// A later code state reads the lanes' results from the shared data and writes the coordinator's summary.
export async function Gather(ctx: Ctx) {
  const spawned: { repo: string; round: number }[] = ctx.variables.spawned ?? [];
  const results = [];
  for (const s of spawned) {
    const r = await ctx.shared.read(`lanes/${slug(s.repo)}-r${s.round}.json`);
    results.push(json(r?.content, { repo: s.repo, round: s.round, status: "missing" }));
  }
  const last = Math.max(0, ...spawned.map((s) => s.round));
  const blocked = results
    .filter((r) => r.round === last && r.status === "blocked" && (r.remaining ?? []).length)
    .map((r) => ({ repo: r.repo, branch: r.branch, openPr: r.waiting?.[0]?.pr, remaining: r.remaining }));
  const summary = {
    rows: results.flatMap((r) => (r.rows ?? []).map((x: any) => ({ ...x, release: r.release?.status === "released" ? r.release.versions : r.release?.status ?? "not released" }))),
    fixedFindings: results.flatMap((r) => (r.rows ?? []).flatMap((x: any) => (x.fixedFindings ?? []).map((f: string) => `${x.issue}: ${f}`))),
    filed: results.flatMap((r) => r.filed ?? []),
    waiting: results.flatMap((r) => [...(r.waiting ?? []), ...(r.release?.waiting ?? []).map((w: any) => ({ ...w, ref: w.package }))]),
    releases: results.filter((r) => r.release).map((r) => ({ repo: r.repo, ...r.release })),
    setAside: ctx.variables.setAside ?? [],
    blocked,
  };
  await ctx.files.write("summary.json", JSON.stringify(summary, null, 2));
  ctx.variables.blockedLanes = blocked;
}

// Re-opened with the trigger's note when the answer was unusable; the message names the blocked lanes.
export function AskBranch(ctx: Ctx) {
  const lanes = (ctx.variables.blockedLanes ?? [])
    .map((b: any) => `${b.repo} (pull request #${b.openPr} open on ${b.branch}; left: ${(b.remaining ?? []).map((i: any) => i.ref).join(", ")})`)
    .join("; ");
  const note = ctx.variables.branchNote ? `${ctx.variables.branchNote} ` : "";
  ctx.form("branch", { message: `${note}An open pull request blocks the session branch for ${lanes}. Which branch should the rest of these lanes use?` });
}
