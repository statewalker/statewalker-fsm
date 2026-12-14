// StandardsReview handlers: the child's result goes to the run's shared data, where the parent reads it.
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
  const findings = (await ctx.files.read("findings.md")) ?? "";
  const meta = { findingCount: ctx.variables.findingCount, worst: ctx.variables.worst };
  await put(ctx, "reviews/standards.md", findings);
  await put(ctx, "reviews/standards.json", JSON.stringify(meta));
  ctx.variables.published = `reviews/standards.md@${ctx.visit}`;
}
