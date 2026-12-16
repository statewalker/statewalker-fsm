// CodeReview handlers: the user's forms, the two reviews spawned at once, and the report built from
// what the children published.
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
  const note = ctx.variables.trackerNote ? ` ${ctx.variables.trackerNote}` : "";
  ctx.form("tracker", {
    message: `The issue tracker should have been provided to you. Run /setup-matt-pocock-skills to set it up, then give the path of the tracker doc (or decline).${note}`,
  });
}

export function AskFixedPoint(ctx: Ctx) {
  const note = ctx.variables.fixedPointNote ? ` ${ctx.variables.fixedPointNote}` : "";
  ctx.form("fixedPoint", {
    message: `Review the changes since which fixed point? (a commit SHA, branch, tag, main, HEAD~5...)${note}`,
  });
}

export function AskSpec(ctx: Ctx) {
  const note = ctx.variables.askNote ? `${ctx.variables.askNote} ` : "";
  ctx.form("spec", { message: `${note}Where is the spec? Give its path in the repository, or say there is none.` });
}

export async function Review(ctx: Ctx) {
  const v = ctx.variables;
  const common = { repo: v.repo, diffCommand: v.diffCommand, commits: String(v.commits) };
  const keys = ["standards"];
  ctx.spawn("standards", { process: "StandardsReview", parameters: { ...common, standardsFiles: v.standardsList ?? [] } });
  if (v.specSource !== "none") {
    const specText = (await ctx.files.read("spec.md")) ?? "";
    ctx.spawn("spec", { process: "SpecReview", parameters: { ...common, specText, specSource: v.specSource } });
    keys.push("spec");
  }
  ctx.variables.pending = keys;
}

async function axis(ctx: Ctx, name: string) {
  const report = (await ctx.shared.read(`reviews/${name}.md`))?.content ?? "";
  const meta = JSON.parse((await ctx.shared.read(`reviews/${name}.json`))?.content ?? "{}");
  return { report: report.trim(), findings: Number(meta.findings ?? 0), worst: String(meta.worst ?? "none").trim().replace(/[.;]+$/, "") };
}

export async function Aggregate(ctx: Ctx) {
  const pending: string[] = ctx.variables.pending ?? [];
  const standards = await axis(ctx, "standards");
  const spec = pending.includes("spec") ? await axis(ctx, "spec") : undefined;
  const line = (label: string, a: { findings: number; worst: string }) =>
    `${label}: ${a.findings} finding${a.findings === 1 ? "" : "s"}${a.findings > 0 ? ` (worst: ${a.worst})` : ""}`;
  const summary = `Summary: ${line("Standards", standards)}. ${spec ? line("Spec", spec) : "Spec: skipped, no spec available"}.`;
  const text = [
    `# Code review: \`${ctx.variables.diffCommand}\``,
    "",
    "## Standards",
    "",
    standards.report,
    "",
    "## Spec",
    "",
    spec ? spec.report : "no spec available",
    "",
    summary,
    "",
  ].join("\n");
  await ctx.files.write("report.md", text);
  ctx.variables.summary = summary;
}
