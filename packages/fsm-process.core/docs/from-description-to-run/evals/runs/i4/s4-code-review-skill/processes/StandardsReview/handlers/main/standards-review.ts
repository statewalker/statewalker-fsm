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
  const text = (await ctx.files.read("standards.md")) ?? "";
  await put(ctx, "reviews/standards.md", text);
  await put(ctx, "reviews/standards.json", JSON.stringify({ count: ctx.variables.count, worst: ctx.variables.worst }));
  ctx.variables.published = `reviews/standards.md@${ctx.visit}`;
}
