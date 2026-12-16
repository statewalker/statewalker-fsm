// CodeReview handlers: the forms, the two sub-agents started together, and the side-by-side report.
type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  files: { read(p: string): Promise<string | undefined>; write(p: string, c: string): Promise<void> };
  shared: { read(p: string): Promise<Shared | undefined> };
  form(id: string, overrides?: { message?: string; default?: Record<string, unknown> }): unknown;
  spawn(key: string, r: { process: string; parameters?: Record<string, unknown> }): unknown;
};

export function AskTracker(ctx: Ctx) {
  ctx.form("tracker");
}

export function AskFixedPoint(ctx: Ctx) {
  ctx.form("fixedPoint");
}

export function AskSpec(ctx: Ctx) {
  const note = ctx.variables.specNote ? `${ctx.variables.specNote} ` : "";
  ctx.form("spec", {
    message: `${note}Where is the spec for these changes? Give its path in the repository, or choose none if there isn't one.`,
    default: ctx.variables.specPath ? { decision: "path", path: ctx.variables.specPath } : undefined,
  });
}

export async function Reviews(ctx: Ctx) {
  const v = ctx.variables;
  const base = { repo: v.repo, diffCommand: v.diffCommand, commits: v.commits };
  const keys = ["standards"];
  ctx.spawn("standards", { process: "StandardsReview", parameters: { ...base, standardsFiles: v.standardsFiles ?? [] } });
  if (v.specStatus === "found") {
    const spec = (await ctx.files.read("spec.md")) ?? "";
    ctx.spawn("spec", { process: "SpecReview", parameters: { ...base, spec, specRef: v.specRef ?? "" } });
    keys.push("spec");
  }
  v.pending = keys;
}

async function axis(ctx: Ctx, name: string) {
  const report = await ctx.shared.read(`reviews/${name}.md`);
  const meta = await ctx.shared.read(`reviews/${name}.json`);
  const m = meta ? (JSON.parse(meta.content) as { findingCount?: number; worst?: string }) : {};
  return { report: report?.content.trim() ?? "", count: m.findingCount ?? 0, worst: m.worst ?? "none" };
}

export async function Aggregate(ctx: Ctx) {
  const v = ctx.variables;
  const standards = await axis(ctx, "standards");
  const hasSpec = v.specStatus === "found";
  const spec = hasSpec ? await axis(ctx, "spec") : undefined;
  const worst = (w: string) => (w && w.toLowerCase() !== "none" ? `worst: ${w}` : "no issue");
  const summary =
    `Summary: Standards: ${standards.count} finding(s), ${worst(standards.worst)}. ` +
    (spec ? `Spec: ${spec.count} finding(s), ${worst(spec.worst)}.` : "Spec: no spec available.");
  const text = [
    `# Code review: \`${v.diffCommand}\``,
    "",
    "## Standards",
    "",
    standards.report,
    "",
    "## Spec",
    "",
    spec ? `Spec: ${v.specRef}\n\n${spec.report}` : "No spec available: the Spec sub-agent was skipped.",
    "",
    summary,
    "",
  ].join("\n");
  await ctx.files.write("review.md", text);
  v.summary = summary;
}
