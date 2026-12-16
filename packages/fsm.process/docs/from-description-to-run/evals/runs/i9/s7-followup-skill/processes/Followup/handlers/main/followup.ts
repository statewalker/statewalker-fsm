// Followup's handlers. Collect, Prepare, Release, Handoff and Post are agent states (prompts/).
// Lanes starts one Lane per repository under a fixed key; Gather reads what each lane shared;
// ReleaseStuck records a release that did not finish as an item waiting on human.
type Shared = { read(p: string): Promise<{ content: string; version: string } | undefined> };
type Ctx = {
  variables: Record<string, any>;
  shared: Shared;
  spawn(key: string, r: { process: string; parameters?: Record<string, unknown> }): unknown;
};
type LaneResult = {
  repo: string;
  layer: number;
  checkout: string;
  newPackages: string[];
  issues: { ref: string; pr?: number; status: string; findingsFixed?: unknown[]; filed?: string[] }[];
  waiting: { ref: string; pr?: number; steps: string }[];
  versionPr: { status: string; pr?: number; headSha?: string; verdict?: unknown };
};

const parse = (v: unknown): any => (typeof v === "string" ? JSON.parse(v) : v);
const keyOf = (repo: string) => `lane-${repo.replace(/[^\w-]+/g, "-")}`;

export function Lanes(ctx: Ctx) {
  const { branch, workspace } = ctx.variables;
  const lanes = parse(ctx.variables.lanes ?? []).filter((l: { issues?: unknown[] }) => (l.issues ?? []).length > 0);
  const repos = parse(ctx.variables.repos ?? []);
  const keys: string[] = [];
  for (const lane of lanes) {
    const prep = repos.find((r: { repo: string }) => r.repo === lane.repo) ?? {};
    const key = keyOf(lane.repo);
    keys.push(key);
    ctx.spawn(key, {
      process: "Lane",
      parameters: {
        repo: lane.repo,
        layer: lane.layer,
        checkout: prep.checkout,
        issues: lane.issues,
        branch,
        workspace,
        deferredBugs: prep.deferredBugs ?? [],
        newPackages: prep.newPackages ?? [],
        laneKey: key,
      },
    });
  }
  ctx.variables.laneKeys = keys;
}

export async function Gather(ctx: Ctx) {
  const keys: string[] = ctx.variables.laneKeys ?? [];
  const results: unknown[] = [];
  const waiting: unknown[] = [];
  const queue: unknown[] = [];
  const releases: unknown[] = [];
  for (const key of keys) {
    const text = (await ctx.shared.read(`lanes/${key}.json`))?.content;
    if (!text) continue;
    const lane = JSON.parse(text) as LaneResult;
    for (const i of lane.issues) results.push({ repo: lane.repo, ...i });
    waiting.push(...lane.waiting);
    const v = lane.versionPr;
    if (v.status === "ready")
      queue.push({ repo: lane.repo, pr: v.pr, headSha: v.headSha, verdict: v.verdict, newPackages: lane.newPackages, checkout: lane.checkout });
    else releases.push({ repo: lane.repo, status: v.status });
  }
  ctx.variables.results = results;
  ctx.variables.waiting = waiting;
  ctx.variables.releaseQueue = queue;
  ctx.variables.releases = releases;
}

export function ReleaseStuck(ctx: Ctx) {
  const cur = ctx.variables.currentRepo as { repo: string; pr?: number };
  const ref = `${cur.repo} version PR`;
  const releases = (ctx.variables.releases ?? []).filter((r: { repo: string }) => r.repo !== cur.repo);
  ctx.variables.releases = [...releases, { repo: cur.repo, status: "stuck" }];
  const waiting = (ctx.variables.waiting ?? []).filter((w: { ref: string }) => w.ref !== ref);
  ctx.variables.waiting = [
    ...waiting,
    {
      ref,
      pr: cur.pr,
      steps: `The release of ${cur.repo} did not finish: merge version PR #${cur.pr}, watch the publish job on the merge commit, and confirm the versions with npm view.`,
    },
  ];
}
