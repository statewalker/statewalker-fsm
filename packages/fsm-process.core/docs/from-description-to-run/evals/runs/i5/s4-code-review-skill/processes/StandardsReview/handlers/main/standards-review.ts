// StandardsReview handler: the child's result goes to the run's shared data (a child gives its parent only how it ended).
type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  files: { read(p: string): Promise<string | undefined> };
  shared: { read(p: string): Promise<Shared | undefined>; write(p: string, c: string, o?: { version?: string }): Promise<string> };
};

const put = async (ctx: Ctx, path: string, text: string) => {
  const old = await ctx.shared.read(path);
  if (old?.content !== text) await ctx.shared.write(path, text, old ? { version: old.version } : undefined);
};

export async function PublishStandards(ctx: Ctx) {
  const report = await ctx.files.read("report.md");
  const failed = !report;
  const text = failed ? "The Standards review failed: no report." : report;
  const n = Number(ctx.variables.findings);
  const summary = failed
    ? { failed: true }
    : { findings: Number.isFinite(n) ? n : 0, worst: String(ctx.variables.worst ?? "none") };
  await put(ctx, "reviews/standards.md", text);
  await put(ctx, "reviews/standards.json", JSON.stringify(summary));
  ctx.variables.published = `reviews/standards.md@${ctx.visit}`;
}
