// Lane's handlers. Implement, Review, Judge, Fix, Land and VersionPR are agent states (prompts/).
// Hold records the waiting item (its PR stays open and blocks the branch); AskBranch asks the human
// for another branch; Report shares the lane's result with the coordinator.
type Shared = {
  read(p: string): Promise<{ content: string; version: string } | undefined>;
  write(p: string, c: string, o?: { version?: string }): Promise<string>;
};
type Ctx = {
  visit: number;
  variables: Record<string, any>;
  shared: Shared;
  form(id: string, overrides?: { message?: string; default?: Record<string, unknown> }): unknown;
};

export function Hold(ctx: Ctx) {
  const cur = ctx.variables.current as { ref: string };
  const pr = ctx.variables.log?.[cur.ref]?.pr; // the PR this item opened, if it opened one
  const steps =
    String(ctx.variables.holdReason ?? "").trim() ||
    `The work on ${cur.ref} stopped before its pull request passed the gate: finish it by hand, then run the gate.`;
  const items = (ctx.variables.waitingItems ?? []).filter((i: { ref: string }) => i.ref !== cur.ref);
  ctx.variables.waitingItems = [...items, { ref: cur.ref, pr, branch: ctx.variables.branch, steps }];
}

export function AskBranch(ctx: Ctx) {
  const items = ctx.variables.waitingItems ?? [];
  const open = items[items.length - 1] ?? {};
  const rest = (ctx.variables.issues ?? []).slice(ctx.variables.position ?? 0).map((i: { ref: string }) => i.ref);
  const note = String(ctx.variables.askNote ?? "").trim();
  ctx.form("branch", {
    message: [
      note,
      `Pull request #${open.pr ?? "?"} (${open.ref}) is left open on branch ${ctx.variables.branch} and blocks it.`,
      `Which branch should the rest of this lane use (${rest.join(", ")})? Decline to stop the lane for ${ctx.variables.repo}.`,
    ]
      .filter(Boolean)
      .join("\n"),
  });
}

export async function Report(ctx: Ctx) {
  const v = ctx.variables;
  const log = v.log ?? {};
  const issues = (v.issues ?? []).map((i: { ref: string }) => ({
    ref: i.ref,
    pr: log[i.ref]?.pr,
    status: log[i.ref]?.status === "merged" || log[i.ref]?.status === "waiting" ? log[i.ref].status : "notStarted",
    findingsFixed: log[i.ref]?.findingsFixed ?? [],
    filed: log[i.ref]?.filed ?? [],
  }));
  const status = v.releaseStatus ?? "none";
  const result = {
    repo: v.repo,
    layer: v.layer,
    checkout: v.checkout,
    newPackages: v.newPackages ?? [],
    issues,
    waiting: v.waitingItems ?? [],
    versionPr:
      status === "ready" || status === "held"
        ? {
            status,
            pr: Number(String(v.pr).replace(/\D/g, "")),
            headSha: String(v.headSha).replace(/["'\s]/g, ""),
            verdict: typeof v.verdict === "string" ? JSON.parse(v.verdict) : v.verdict,
          }
        : { status },
  };
  const path = `lanes/${v.laneKey}.json`;
  const text = JSON.stringify(result, null, 2);
  const now = await ctx.shared.read(path);
  if (now?.content !== text) await ctx.shared.write(path, text, now ? { version: now.version } : undefined);
  v.reported = `${path}@${ctx.visit}`;
}
