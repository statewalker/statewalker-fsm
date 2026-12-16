type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  shared: { read(p: string): Promise<Shared | undefined>; write(p: string, c: string, o?: { version?: string }): Promise<string> };
  spawn(key: string, r: { process: string; parameters?: Record<string, unknown> }): unknown;
};

export function GatePr(ctx: Ctx) {
  const v = ctx.variables;
  const recordKey = `${v.slug}-${v.number}`;
  ctx.spawn("gate", {
    process: "Gate",
    parameters: {
      repo: v.repo,
      slug: v.slug,
      pr: v.pr,
      headSha: v.headSha,
      risk: v.risk,
      kind: "issue",
      issue: v.issue,
      checkout: v.checkout,
      workspace: v.workspace,
      tracker: v.tracker,
      remotes: v.remotes,
      recordKey,
    },
  });
  ctx.variables.gateKey = recordKey;
}

export async function ReadGate(ctx: Ctx) {
  const rec = await ctx.shared.read(`gate/${ctx.variables.gateKey}.json`);
  const record = rec ? JSON.parse(rec.content) : { cleared: false, reason: "The gate left no record." };
  ctx.variables.gateRecord = record;
  if (record.cleared) ctx.variables.mergeSha = record.headSha;
}

// The issue's result for the lane.
export async function Done(ctx: Ctx) {
  const v = ctx.variables;
  const result = {
    ref: v.issue.ref,
    title: v.issue.title,
    pr: v.pr,
    status: v.status,
    mergeCommit: v.mergeCommit,
    passes: v.gateRecord?.passes,
    fixedFindings: v.status === "merged" ? (v.gateRecord?.fixes ?? []) : [],
    filedIssues: v.filedIssues ?? [],
    waitingSteps: v.waitingSteps,
  };
  const path = `issues/${v.slug}-${v.number}.json`;
  const old = await ctx.shared.read(path);
  await ctx.shared.write(path, JSON.stringify(result, null, 2), old ? { version: old.version } : undefined);
  ctx.variables.published = `${path}@${ctx.visit}`;
}
