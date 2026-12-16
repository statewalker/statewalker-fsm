// CodeReview handlers: people's steps open their forms; RunReviews spawns the sub-reviews;
// Assemble writes the side-by-side report from the shared reviews.
type Ctx = {
  variables: Record<string, any>;
  files: { read(p: string): Promise<string | undefined>; write(p: string, c: string): Promise<void> };
  shared: { read(p: string): Promise<{ content: string } | undefined>; write(p: string, c: string): Promise<string> };
  form(id: string, overrides?: { message?: string }): unknown;
  spawn(key: string, r: { process: string; parameters?: Record<string, unknown> }): unknown;
};

const hasSpec = (source: unknown, skipped: unknown) =>
  typeof source === "string" && source !== "" && source !== "none" && skipped !== true;

export function Intake(ctx: Ctx) {
  ctx.form("request");
}

export function AskFixedPoint(ctx: Ctx) {
  ctx.form("fixedPoint");
}

export function AskSpec(ctx: Ctx) {
  ctx.form("specLocation");
}

export function RunReviews(ctx: Ctx) {
  const { diffCommand, commits, standardsFiles, specSource, spec, specSkipped } = ctx.variables;
  ctx.spawn("standards", { process: "StandardsReview", parameters: { diffCommand, commits, standardsFiles } });
  if (hasSpec(specSource, specSkipped)) {
    ctx.spawn("spec", { process: "SpecReview", parameters: { diffCommand, commits, specSource, spec } });
  }
}

export async function Assemble(ctx: Ctx) {
  const { reviews, notices } = ctx.variables;
  const standards = (await ctx.shared.read("reviews/standards.md"))?.content ?? "(the Standards review returned no report)";
  const spec = reviews?.SpecReview
    ? ((await ctx.shared.read("reviews/spec.md"))?.content ?? "(the Spec review returned no report)")
    : "No spec available: the Spec review was skipped.";
  const notes = Array.isArray(notices) && notices.length ? `\n## Notices\n\n${notices.map((n: string) => `- ${n}`).join("\n")}\n` : "";
  await ctx.files.write("report.md", `# Code review\n\n## Standards\n\n${standards.trim()}\n\n## Spec\n\n${spec.trim()}\n${notes}`);
}
