type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  files: { write(p: string, c: string): Promise<void> };
  shared: { read(p: string): Promise<Shared | undefined> };
  spawn(key: string, r: { process: string; parameters?: Record<string, unknown> }): unknown;
};
type LaneDef = { repo: string; layer: number; issues: unknown[] };
type Result = { ref: string; title?: string; pr?: number; status: string; fixed?: { summary: string; severity: string }[]; filed?: string[]; steps?: string };
type LaneOut = { repo: string; results: Result[]; waiting: { ref: string; steps: string }[]; release: { status: string; versions?: string[] } };

const slug = (repo: string) => repo.replace(/[^A-Za-z0-9]+/g, "-");

// Lanes: one lane per repository, all at once, under a fixed key per repository.
export function Lanes(ctx: Ctx) {
  const lanes: LaneDef[] = ctx.variables.lanes ?? [];
  const repos = ctx.variables.repos ?? {};
  const keys = lanes.map((l) => `lane-${slug(l.repo)}`);
  lanes.forEach((l, i) =>
    ctx.spawn(keys[i], {
      process: "Lane",
      parameters: {
        repo: l.repo,
        checkout: repos[l.repo].checkout,
        issues: l.issues,
        release: repos[l.repo].release,
        deferredBugs: repos[l.repo].deferredBugs ?? [],
        branch: ctx.variables.branch,
        workspace: ctx.variables.workspace,
      },
    }),
  );
  ctx.variables.laneKeys = keys;
}

// Gather: every lane's result, read from the shared data.
export async function Gather(ctx: Ctx) {
  const keys: string[] = ctx.variables.laneKeys ?? [];
  const rows: unknown[] = [];
  const fixed: unknown[] = [];
  const filed: string[] = [];
  const waiting: { ref: string; steps: string }[] = [];
  const releases: unknown[] = [];
  for (const key of keys) {
    const file = await ctx.shared.read(`lanes/${key.slice("lane-".length)}.json`);
    if (!file) {
      waiting.push({ ref: key, steps: "The lane wrote no result; check its run." });
      continue;
    }
    const lane = JSON.parse(file.content) as LaneOut;
    for (const r of lane.results) {
      rows.push({ ref: r.ref, title: r.title, pr: r.pr, status: r.status, release: lane.release.status });
      for (const f of r.fixed ?? []) fixed.push({ ref: r.ref, pr: r.pr, ...f });
      filed.push(...(r.filed ?? []));
    }
    waiting.push(...lane.waiting);
    releases.push({ repo: lane.repo, ...lane.release });
  }
  ctx.variables.summary = { rows, fixed, filed, waiting, releases, setAside: ctx.variables.setAside ?? [] };
}

// Report: what is blocked on the human first, then the table.
export async function Report(ctx: Ctx) {
  const s = ctx.variables.summary;
  const lines: string[] = ["# Follow-up report", ""];
  lines.push("## Waiting on you", "");
  if (s.waiting.length) s.waiting.forEach((w: { ref: string; steps: string }, i: number) => lines.push(`${i + 1}. ${w.ref}: ${w.steps}`));
  else lines.push("Nothing waits on you.");
  lines.push("", "## Issues", "", "| Issue | Pull request | Status | Release |", "| --- | --- | --- | --- |");
  for (const r of s.rows) lines.push(`| ${r.ref} | ${r.pr ? `#${r.pr}` : "-"} | ${r.status} | ${r.release} |`);
  if (s.setAside.length) {
    lines.push("", "## Set aside", "");
    for (const a of s.setAside) lines.push(`- ${a.ref}: ${a.reason}`);
  }
  if (ctx.variables.notePath) lines.push("", `Handoff note: ${ctx.variables.notePath}`);
  if (ctx.variables.marked) lines.push(`Root ticket ${ctx.variables.rootTicket}: ${ctx.variables.marked === "label" ? "labelled ready-for-human" : "commented Waiting on human (Wayfinder)"}`);
  await ctx.files.write("report.md", lines.join("\n") + "\n");
  ctx.variables.reported = s.waiting.length;
}
