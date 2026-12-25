// StandardsReview's handler: the last step copies the report to the run's shared data for the parent.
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
  const text = (await ctx.files.read("standards.md")) ?? "";
  await put(ctx, "reports/standards.md", text);
  await put(ctx, "reports/standards.json", JSON.stringify({ findings: Number(ctx.variables.findingCount), worst: String(ctx.variables.worst ?? "none") }));
  ctx.variables.published = `reports/standards.md@${ctx.visit}`;
}
