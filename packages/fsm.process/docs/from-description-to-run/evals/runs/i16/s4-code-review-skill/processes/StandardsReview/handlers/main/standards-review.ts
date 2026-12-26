// StandardsReview's handler: the child's last state copies its result to the run's shared data.
type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  files: { read(p: string): Promise<string | undefined> };
  shared: { read(p: string): Promise<Shared | undefined>; write(p: string, c: string, o?: { version?: string }): Promise<string> };
};

async function put(ctx: Ctx, path: string, text: string) {
  const old = await ctx.shared.read(path); // read first: an existing file is overwritten only with its current version
  if (old?.content !== text) await ctx.shared.write(path, text, old ? { version: old.version } : undefined);
}

export async function Publish(ctx: Ctx) {
  const report = (await ctx.files.read("report.md")) ?? "";
  await put(ctx, "reviews/standards.md", report);
  const meta = { findingCount: Number(String(ctx.variables.findingCount).replace(/["'\s]/g, "")), worst: String(ctx.variables.worst ?? "").trim() };
  await put(ctx, "reviews/standards.json", JSON.stringify(meta));
  ctx.variables.published = `reviews/standards.md@${ctx.visit}`;
}
