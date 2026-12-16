// Followup's handlers. Lanes starts one Lane per plan lane on its first visit, and the blocked lane's
// rest on a later visit (a new key per round); Gather reads each lane's shared result; AskBranch asks
// the human; Compile builds the table and the numbered Waiting on human list.
type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  shared: { read(p: string): Promise<Shared | undefined> };
  form(id: string, overrides?: { message?: string; default?: Record<string, unknown> }): unknown;
  spawn(key: string, r: { process: string; parameters?: Record<string, unknown> }): unknown;
};

const slug = (repo: string) => repo.replace("/", "-");

export function Lanes(ctx: Ctx) {
  const v = ctx.variables;
  const common = { hub: v.hub, origins: v.origins };
  const keys: string[] = [];
  if (ctx.visit === 1) {
    for (const lane of v.lanePlan ?? []) {
      const key = `lane-${slug(lane.repo)}`;
      ctx.spawn(key, { process: "Lane", parameters: { key, repo: lane.repo, layer: lane.layer, issues: lane.issues, waitFor: lane.waitFor, branch: v.branch ?? "claude/followup", ...common } });
      keys.push(key);
    }
  } else if (v.continueLane) {
    const c = v.continueLane;
    const key = `lane-${slug(c.repo)}-r${ctx.visit}`;
    ctx.spawn(key, { process: "Lane", parameters: { key, repo: c.repo, layer: c.layer, issues: c.issues, waitFor: c.waitFor ?? [], branch: c.branch, ...common } });
    keys.push(key);
  }
  v.pending = keys;
  v.spawned = [...new Set([...(v.spawned ?? []), ...keys])];
}

export async function Gather(ctx: Ctx) {
  const results: Record<string, unknown> = {};
  for (const key of ctx.variables.spawned ?? []) {
    const s = await ctx.shared.read(`lanes/${key}.json`);
    if (s) results[key] = JSON.parse(s.content);
  }
  ctx.variables.results = results;
}

export function AskBranch(ctx: Ctx) {
  const lane = ctx.variables.askLane;
  if (!lane) return;
  const rest = (lane.remaining ?? []).map((i: { ref: string; title?: string }) => `${i.ref} (${i.title ?? ""})`).join(", ");
  const note = ctx.variables.branchNote ? `${ctx.variables.branchNote} ` : "";
  ctx.form("branch", {
    message: `${note}The ${lane.repo} lane stopped: pull request ${lane.openPr} stays open on branch ${lane.branch}. Which new branch should its remaining issues use: ${rest}?`,
  });
}

export function Compile(ctx: Ctx) {
  const v = ctx.variables;
  const results: Record<string, any> = v.results ?? {};
  const declined: { key: string; repo: string; remaining: string[]; branch: string; openPr: string }[] = v.declinedBranches ?? [];
  const table: { issue: string; pr: string; status: string; release: string }[] = [];
  const waiting: string[] = [];
  const fixed: string[] = [];
  const filed: string[] = [];
  for (const [key, r] of Object.entries(results)) {
    const release = r.release?.status ?? "none";
    for (const i of r.issues ?? []) table.push({ issue: i.ref, pr: i.pr ? `${r.repo}#${i.pr}` : "", status: i.status, release });
    if (r.release && r.release.status !== "none")
      table.push({ issue: `${r.repo} version packages`, pr: r.release.pr ? `${r.repo}#${r.release.pr}` : "", status: r.release.status, release: Object.entries(r.release.served ?? {}).map(([n, ver]) => `${n}@${ver}`).join(", ") });
    waiting.push(...(r.waiting ?? []));
    fixed.push(...(r.fixed ?? []));
    filed.push(...(r.filed ?? []));
    const d = declined.find((x) => x.key === key);
    if (d) {
      for (const ref of d.remaining) table.push({ issue: ref, pr: "", status: "not started", release: "none" });
      waiting.push(`Name a new branch for ${d.repo}'s remaining issues (${d.remaining.join(", ")}): ${d.openPr} keeps ${d.branch} open.`);
    }
  }
  v.table = table;
  v.waitingList = waiting.map((t, i) => `${i + 1}. ${t}`);
  v.fixedFindings = fixed;
  v.filedIssues = filed;
}
