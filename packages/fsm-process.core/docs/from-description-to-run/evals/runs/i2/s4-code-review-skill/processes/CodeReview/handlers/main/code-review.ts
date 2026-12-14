// CodeReview handlers: the two forms, the parallel spawn of the sub-agents, and the aggregation.
type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  files: { read(p: string): Promise<string | undefined>; write(p: string, c: string): Promise<void> };
  shared: { read(p: string): Promise<Shared | undefined> };
  form(id: string, overrides?: { message?: string }): unknown;
  spawn(key: string, r: { process: string; parameters?: Record<string, unknown> }): unknown;
};
type Counts = { findingCount: number; worst: string };

export function AskFixedPoint(ctx: Ctx) {
  ctx.form("fixedPoint");
}

export function AskSpec(ctx: Ctx) {
  ctx.form("spec");
}

// Both sub-agents at once, each a child process (its agent starts in an empty folder: a fresh
// context). No spec: the Spec sub-agent is not spawned, and the join expects only "standards".
export function Review(ctx: Ctx) {
  const { repo, diffCommand, commitList, standardsSources, specSource, tracker } = ctx.variables;
  const keys = ["standards"];
  ctx.spawn("standards", {
    process: "StandardsReview",
    parameters: { repo, diffCommand, commitList, standardsSources: standardsSources ?? "" },
  });
  if (specSource) {
    keys.push("spec");
    ctx.spawn("spec", {
      process: "SpecReview",
      parameters: { repo, diffCommand, commitList, specSource, tracker: tracker ?? "" },
    });
  }
  ctx.variables.pending = keys;
}

const counts = async (ctx: Ctx, axis: string): Promise<Counts | undefined> => {
  const raw = (await ctx.shared.read(`reviews/${axis}.json`))?.content;
  return raw ? (JSON.parse(raw) as Counts) : undefined;
};

// The two reports side by side, neither merged nor reranked; one summary line per axis.
export async function Aggregate(ctx: Ctx) {
  const pending: string[] = ctx.variables.pending ?? [];
  const standards = (await ctx.shared.read("reviews/standards.md"))?.content ?? "";
  const standardsCounts = await counts(ctx, "standards");
  const hasSpec = pending.includes("spec");
  const spec = hasSpec ? ((await ctx.shared.read("reviews/spec.md"))?.content ?? "") : "";
  const specCounts = hasSpec ? await counts(ctx, "spec") : undefined;
  const axis = (name: string, c?: Counts) =>
    c ? `${name}: ${c.findingCount} finding(s), worst: ${c.worst}` : `${name}: skipped (no spec available)`;
  const summary = `${axis("Standards", standardsCounts)}. ${axis("Spec", specCounts)}.`;
  const report = [
    "# Code review",
    "",
    `Diff: \`${ctx.variables.diffCommand}\``,
    "",
    "## Standards",
    "",
    standards.trim(),
    "",
    "## Spec",
    "",
    hasSpec ? spec.trim() : "No spec available: the Spec sub-agent was skipped.",
    "",
    `**Summary.** ${summary}`,
    "",
  ].join("\n");
  await ctx.files.write("report.md", report);
  ctx.variables.summary = summary;
}
