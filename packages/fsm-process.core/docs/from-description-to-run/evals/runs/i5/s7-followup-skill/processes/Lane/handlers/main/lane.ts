type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  shared: { read(p: string): Promise<Shared | undefined>; write(p: string, c: string, o?: { version?: string }): Promise<string> };
  form(id: string, o?: { message?: string; default?: Record<string, unknown> }): unknown;
  spawn(key: string, r: { process: string; parameters?: Record<string, unknown> }): unknown;
};
const BRANCH = "claude/followup";

// One Issue child for the issue at `index`, under a fixed key per issue.
export function RunIssue(ctx: Ctx) {
  const index: number = ctx.variables.index ?? 0;
  const issue = ctx.variables.issues[index];
  const key = `issue-${index + 1}`;
  ctx.spawn(key, {
    process: "Issue",
    parameters: {
      repo: ctx.variables.repo,
      slug: ctx.variables.slug,
      issue,
      number: index + 1,
      checkout: ctx.variables.checkout,
      branch: ctx.variables.currentBranch ?? ctx.variables.branch ?? BRANCH,
      startFromMain: ctx.variables.startFromMain ?? true,
      workspace: ctx.variables.workspace,
      tracker: ctx.variables.tracker,
      remotes: ctx.variables.remotes,
    },
  });
  ctx.variables.issueKey = key;
}

export function AskBranch(ctx: Ctx) {
  const index: number = ctx.variables.index ?? 0;
  const rest = (ctx.variables.issues as { ref: string }[]).slice(index).map((i) => i.ref);
  const branch = ctx.variables.currentBranch ?? ctx.variables.branch ?? BRANCH;
  ctx.form("branch", {
    message: `Lane ${ctx.variables.repo}: the pull request of ${ctx.variables.openPr} is left open (Waiting on human) and blocks branch ${branch}. Name another branch for the rest of this lane: ${rest.join(", ")}. Decline to stop the lane for this repository.`,
  });
}

export function ReleaseGate(ctx: Ctx) {
  const recordKey = `${ctx.variables.slug}-release`;
  ctx.spawn("gate-release", {
    process: "Gate",
    parameters: {
      repo: ctx.variables.repo,
      slug: ctx.variables.slug,
      pr: ctx.variables.versionPr,
      headSha: ctx.variables.headSha,
      risk: "the release path (rubric class e)",
      kind: "release",
      checkout: ctx.variables.checkout,
      workspace: ctx.variables.workspace,
      tracker: ctx.variables.tracker,
      remotes: ctx.variables.remotes,
      recordKey,
    },
  });
  ctx.variables.gateKey = recordKey;
}

export async function ReadReleaseGate(ctx: Ctx) {
  const rec = await ctx.shared.read(`gate/${ctx.variables.gateKey}.json`);
  const record = rec ? JSON.parse(rec.content) : { cleared: false, reason: "The gate left no record." };
  ctx.variables.gateRecord = record;
  if (record.cleared && record.headSha) ctx.variables.headSha = record.headSha;
}

// The lane's result for the session: every issue's result (from the shared data), the release, what waits.
export async function Report(ctx: Ctx) {
  const v = ctx.variables;
  const issues: any[] = [];
  for (let n = 1; n <= (v.issues ?? []).length; n++) {
    const rec = await ctx.shared.read(`issues/${v.slug}-${n}.json`);
    if (rec) issues.push(JSON.parse(rec.content));
    else if (n <= (v.index ?? 0) + 1 && !v.stopped) issues.push({ ref: v.issues[n - 1].ref, status: "failed" });
  }
  const worked = issues.length;
  const remaining = (v.issues as { ref: string }[]).slice(worked).map((i) => i.ref);
  const status = v.stopped ? "stopped" : issues.some((i) => i.status === "failed") ? "issueFailed" : "done";
  const result = {
    repo: v.repo,
    status,
    branch: v.currentBranch ?? v.branch ?? BRANCH,
    issues,
    remaining,
    deferredBugs: v.deferredBugs ?? [],
    release: v.releaseStatus
      ? { status: v.releaseStatus, versionPr: v.versionPr, versions: v.versions, holdReason: v.holdReason, holdComment: v.holdComment }
      : { status: "notRun" },
  };
  const path = `lanes/${v.slug}.json`;
  const old = await ctx.shared.read(path);
  await ctx.shared.write(path, JSON.stringify(result, null, 2), old ? { version: old.version } : undefined);
  ctx.variables.reported = `${path}@${ctx.visit}`;
}
