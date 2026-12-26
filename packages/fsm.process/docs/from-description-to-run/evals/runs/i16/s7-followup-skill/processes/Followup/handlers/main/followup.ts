// Followup's handlers. Handlers run on every visit and after a reload: set values, never increment; write only through ctx.
type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  files: { write(p: string, c: string): Promise<void> };
  shared: { read(p: string): Promise<Shared | undefined> };
  form(id: string, o?: { message?: string; default?: Record<string, unknown> }): unknown;
  spawn(key: string, r: { process: string; parameters?: Record<string, unknown> }): unknown;
};
type Issue = { ref: string; number: number; title?: string; kind: string; buildsOn?: string[]; risk?: string };
type Lane = { repo: string; layer: number; issues: Issue[] };

const slugOf = (repo: string) => repo.replace("/", "-");

// One lane per repository, all at once; a later round starts the rest of each blocked lane on its new branch.
// Keys are fixed per repository and round; a release waits for every lower layer's latest round.
export function Lanes(ctx: Ctx) {
  const v = ctx.variables;
  const round = ctx.visit;
  const lanes: Lane[] = v.lanes ?? [];
  const layerOf: Record<string, number> = Object.fromEntries(lanes.map((l) => [l.repo, Number(l.layer)]));
  const runs: { repo: string; issues: Issue[]; branch: string }[] =
    round === 1
      ? lanes.map((l) => ({ repo: l.repo, issues: l.issues, branch: v.branch }))
      : (v.blockedLanes ?? []).map((b: any) => ({ repo: b.repo, issues: b.remaining, branch: (v.branches ?? {})[b.repo] }));
  const before: Record<string, number> = round === 1 ? {} : { ...(v.laneRounds ?? {}) };
  const laneRounds: Record<string, number> = { ...before };
  for (const r of runs) laneRounds[slugOf(r.repo)] = round;
  if (round === 1) for (const l of lanes) laneRounds[slugOf(l.repo)] = 1;
  const pending = runs.map((r) => {
    const slug = slugOf(r.repo);
    const key = `lane-${slug}-r${round}`;
    const waitFor = lanes
      .filter((l) => layerOf[l.repo] < layerOf[r.repo])
      .map((l) => ({ slug: slugOf(l.repo), round: laneRounds[slugOf(l.repo)] }));
    ctx.spawn(key, {
      process: "Lane",
      parameters: {
        repo: r.repo, slug, layer: layerOf[r.repo], round, branch: r.branch, issues: r.issues, waitFor,
        mechanics: (v.repoInfo ?? {})[r.repo] ?? {}, docs: v.docs,
      },
    });
    return { key, slug, repo: r.repo };
  });
  v.pending = pending;
  v.round = round;
  v.laneRounds = laneRounds;
}

// Reads this round's results; earlier rounds' stay in laneResults.
export async function Gather(ctx: Ctx) {
  const v = ctx.variables;
  const round = v.round;
  const pending: { key: string; slug: string; repo: string }[] = v.pending ?? [];
  const results = await Promise.all(
    pending.map(async (p) => {
      const text = (await ctx.shared.read(`lanes/${p.slug}-r${round}.json`))?.content;
      return text ? JSON.parse(text) : { repo: p.repo, slug: p.slug, round, status: "notDone", stopped: { reason: "the lane left no result" }, merged: [], waiting: [], remaining: [], filed: [] };
    }),
  );
  v.laneResults = [...(v.laneResults ?? []).filter((r: any) => r.round !== round), ...results];
  v.blockedLanes = results
    .filter((r) => r.blocked && (r.remaining ?? []).length)
    .map((r) => ({ repo: r.repo, branch: r.branch, openPr: r.openPr, remaining: r.remaining }));
}

export function NewBranch(ctx: Ctx) {
  const lines = (ctx.variables.blockedLanes ?? []).map(
    (b: any) => `${b.repo}: pull request #${b.openPr} stays open on ${b.branch}; left: ${b.remaining.map((i: Issue) => i.ref).join(", ")}`,
  );
  const note = ctx.variables.note ? `${ctx.variables.note}\n` : "";
  ctx.form("branches", {
    message: `${note}A lane stopped with a pull request left open. Give another branch name per repository, one 'owner/repo: branch' per line.\n${lines.join("\n")}`,
  });
}

// The checkpoint and the report, from every round's results (the latest result per repository decides its release).
export async function Compose(ctx: Ctx) {
  const v = ctx.variables;
  const results: any[] = v.laneResults ?? [];
  const latest: Record<string, any> = {};
  for (const r of results) if (!latest[r.repo] || latest[r.repo].round < r.round) latest[r.repo] = r;
  const rows: string[] = [];
  const waiting: string[] = [];
  for (const r of results.sort((a, b) => a.round - b.round)) {
    const rel = latest[r.repo].release;
    const relText = rel?.status === "released" ? rel.versions.map((x: any) => `${x.name}@${x.version}`).join(", ") : rel?.status ? `not released (${rel.status})` : "not released";
    for (const m of r.merged ?? []) rows.push(`| ${m.ref} | ${r.repo}#${m.pr} (merged) | ${latest[r.repo] === r ? relText : "next round"} |`);
    for (const w of r.waiting ?? []) waiting.push(w.line.startsWith("Waiting on human:") ? `${w.line} (${w.target})` : `Waiting on human: ${w.line} (${w.target})`);
    if (r.status === "notDone" && r.stopped) waiting.push(`Waiting on human: decide on ${r.repo}, whose lane stopped at ${r.stopped.ref ?? "its start"}: ${r.stopped.reason}`);
    if (r.blocked && r.openPr) rows.push(`| ${r.parkedRef} | ${r.repo}#${r.openPr} (open) | Waiting on human |`);
  }
  if (v.branchDeclined)
    for (const b of v.blockedLanes ?? [])
      waiting.push(`Waiting on human: give a branch name for ${b.repo} to start ${b.remaining.map((i: Issue) => i.ref).join(", ")} (no branch given)`);
  const setAside: { ref: string; reason: string }[] = v.setAside ?? [];
  const table = ["| issue | pull request | release |", "| --- | --- | --- |", ...rows].join("\n");
  const setAsideText = setAside.length ? setAside.map((s) => `- ${s.ref}: ${s.reason}`).join("\n") : "- none";
  await ctx.files.write("progress.md", `Progress:\n\n${table}\n\n${waiting.join("\n")}${waiting.length ? "\n" : ""}`);
  const blocked = waiting.length ? waiting.map((w, i) => `${i + 1}. ${w.replace(/^Waiting on human: /, "")}`).join("\n") : "Nothing is blocked on you.";
  await ctx.files.write("report.md", `# Follow-up report\n\n## Waiting on human\n\n${blocked}\n\n## Issues\n\n${table}\n\n## Set aside\n\n${setAsideText}\n`);
  v.waitingList = waiting;
}
