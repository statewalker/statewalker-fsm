// SpecReview's handler: copy the report and its counts to the run's shared data for the parent.
type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  files: { read(p: string): Promise<string | undefined> };
  shared: {
    read(p: string): Promise<Shared | undefined>;
    write(p: string, c: string, o?: { version?: string }): Promise<string>;
  };
};

async function put(ctx: Ctx, path: string, text: string) {
  const old = await ctx.shared.read(path);
  if (old?.content !== text) await ctx.shared.write(path, text, old ? { version: old.version } : undefined);
}

export async function PublishSpec(ctx: Ctx) {
  await put(ctx, "reports/spec.md", (await ctx.files.read("spec-review.md")) ?? "");
  await put(ctx, "reports/spec.json", JSON.stringify({ findings: ctx.variables.findings, worst: ctx.variables.worst }));
  ctx.variables.published = `reports/spec.md@${ctx.visit}`;
}
