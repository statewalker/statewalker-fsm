// StandardsReview handler: the sub-agent's report goes back to the parent through the run's shared data.
type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  files: { read(p: string): Promise<string | undefined> };
  shared: { read(p: string): Promise<Shared | undefined>; write(p: string, c: string, o?: { version?: string }): Promise<string> };
};

async function put(ctx: Ctx, path: string, text: string) {
  const old = await ctx.shared.read(path);
  if (old?.content !== text) await ctx.shared.write(path, text, old ? { version: old.version } : undefined);
}

export async function StandardsPublish(ctx: Ctx) {
  const report = (await ctx.files.read("report.md")) ?? "";
  await put(ctx, "reviews/standards.md", report);
  await put(ctx, "reviews/standards.json", JSON.stringify({ findingCount: ctx.variables.findingCount, worst: ctx.variables.worst }));
  ctx.variables.published = `reviews/standards.md@${ctx.visit}`;
}
