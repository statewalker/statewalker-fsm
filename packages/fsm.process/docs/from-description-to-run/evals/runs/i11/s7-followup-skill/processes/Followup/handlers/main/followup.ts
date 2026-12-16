// Followup's handlers: start the lanes, read their results, write the report.
type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  files: { write(p: string, c: string): Promise<void> };
  shared: { read(p: string): Promise<Shared | undefined> };
  spawn(key: string, r: { process: string; parameters?: Record<string, unknown> }): unknown;
};

const slug = (repo: string) => repo.replace(/[^a-z0-9]+/gi, "-").toLowerCase();

export function Lanes(ctx: Ctx) {
  const v = ctx.variables;
  const lanes: { repo: string; layer: number; issues: unknown[] }[] = v.laneList ?? [];
  const prep: { repo: string; checkout: string; release: unknown; deferredBugs?: string[] }[] = v.prepList ?? [];
  const keys = lanes.map((l) => `lane-${slug(l.repo)}`);
  lanes.forEach((lane, i) => {
    const p = prep.find((x) => x.repo === lane.repo);
    ctx.spawn(keys[i], {
      process: "Lane",
      parameters: {
        repo: lane.repo, layer: lane.layer, checkout: p?.checkout ?? "", branch: v.branch ?? "claude/followup",
        issues: lane.issues, release: { ...(p?.release as object), deferredBugs: p?.deferredBugs ?? [] },
        tracker: v.tracker, docs: v.docs, bin: v.bin, laneBrief: v.laneBrief, reviewerBrief: v.reviewerBrief,
      },
    });
  });
  v.pending = keys;
}

export async function Gather(ctx: Ctx) {
  const lanes: { repo: string }[] = ctx.variables.laneList ?? [];
  const results: unknown[] = [];
  for (const lane of lanes) {
    const s = await ctx.shared.read(`lanes/${slug(lane.repo)}.json`);
    if (s) results.push(JSON.parse(s.content));
  }
  ctx.variables.laneResults = results;
}

export async function Tell(ctx: Ctx) {
  const waiting: { ref: string; what: string }[] = ctx.variables.waiting ?? [];
  const lanes: { repo: string; issues: { ref: string; status: string; pr?: string }[] }[] = ctx.variables.laneResults ?? [];
  const releases: Record<string, { status: string; versions?: string[] }> = ctx.variables.releases ?? {};
  const setAside: { ref: string; reason: string }[] = ctx.variables.setAsideList ?? [];
  const lines: string[] = [];
  if (waiting.length) {
    lines.push("# Waiting on human", "");
    waiting.forEach((w, i) => lines.push(`${i + 1}. ${w.ref}: ${w.what}`));
  } else lines.push("# Nothing waits on you", "");
  lines.push("", "## Issues", "", "| Issue | Status | Pull request | Release |", "| --- | --- | --- | --- |");
  for (const l of lanes)
    for (const i of l.issues) lines.push(`| ${i.ref} | ${i.status} | ${i.pr ? `#${i.pr}` : "-"} | ${releases[l.repo]?.status ?? "-"} |`);
  for (const s of setAside) lines.push(`| ${s.ref} | set aside: ${s.reason} | - | - |`);
  if (ctx.variables.rootRef) lines.push("", `Root ticket: ${ctx.variables.rootRef} (Progress comment posted${ctx.variables.labelResult && ctx.variables.labelResult !== "none" ? `, ${ctx.variables.labelResult}` : ""}).`);
  await ctx.files.write("report.md", lines.join("\n") + "\n");
}
