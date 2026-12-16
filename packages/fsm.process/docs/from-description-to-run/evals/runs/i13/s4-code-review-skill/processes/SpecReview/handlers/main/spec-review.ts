// SpecReview's last step: the report and its count and worst issue to the shared data for the parent.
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

export async function PublishSpec(ctx: Ctx) {
  const text = ((await ctx.files.read("spec-review.md")) ?? "").trim() + "\n";
  const count = text.split("\n").filter((l) => l.trim().startsWith("- ")).length;
  await put(ctx, "reports/spec.md", text);
  await put(ctx, "reports/spec.json", JSON.stringify({ count, worst: String(ctx.variables.worst ?? "none") }));
  ctx.variables.published = `reports/spec.md@${ctx.visit}`;
}
