// StandardsReview's last state: the child gives its parent only how it ended, so its report goes to the shared data.
type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  files: { read(p: string): Promise<string | undefined> };
  shared: { read(p: string): Promise<Shared | undefined>; write(p: string, c: string, o?: { version?: string }): Promise<string> };
};

async function put(ctx: Ctx, path: string, text: string) {
  const old = await ctx.shared.read(path);
  if (old?.content !== text) await ctx.shared.write(path, text, old ? { version: old.version } : undefined);
}

export async function StandardsPublish(ctx: Ctx) {
  const text = (await ctx.files.read("report.md")) ?? "";
  await put(ctx, "reports/standards.md", text);
  await put(ctx, "reports/standards.json", JSON.stringify({ findings: Number(ctx.variables.findings) || 0, worst: String(ctx.variables.worst ?? "none") }));
  ctx.variables.published = "reports/standards.md";
}
