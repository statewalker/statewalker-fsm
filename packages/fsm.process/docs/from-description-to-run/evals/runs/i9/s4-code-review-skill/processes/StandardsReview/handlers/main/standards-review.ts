// StandardsReview handler: the report goes to the run's shared data, where the parent's Aggregate reads it.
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

export async function PublishStandards(ctx: Ctx) {
  const text = (await ctx.files.read("standards-review.md")) ?? "";
  await put(ctx, "reviews/standards.md", text);
  await put(ctx, "reviews/standards.json", JSON.stringify({ findings: Number(ctx.variables.findings), worst: String(ctx.variables.worst) }));
  ctx.variables.published = `reviews/standards.md@${ctx.visit}`;
}
