// StandardsReview handler: the child's last state copies its report and counts to the run's shared data
// (a child gives its parent only how it ended).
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
  const report = (await ctx.files.read("review.md")) ?? "";
  const { findingCount, worst } = ctx.variables;
  await put(ctx, "reviews/standards.md", report);
  await put(ctx, "reviews/standards.json", JSON.stringify({ findingCount, worst }));
  ctx.variables.published = `reviews/standards.md@${ctx.visit}`;
}
