// StandardsReview's last step: the report and its count go to the run's shared data, where the
// parent's Aggregate reads them.
type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  files: { read(p: string): Promise<string | undefined> };
  shared: { read(p: string): Promise<Shared | undefined>; write(p: string, c: string, o?: { version?: string }): Promise<string> };
};

export async function Publish(ctx: Ctx) {
  const put = async (path: string, text: string) => {
    const old = await ctx.shared.read(path);
    if (old?.content !== text) await ctx.shared.write(path, text, old ? { version: old.version } : undefined);
  };
  await put("reports/standards.md", (await ctx.files.read("report.md")) ?? "");
  const worst = String(ctx.variables.worst ?? "none").trim().replace(/\.$/, "");
  await put("reports/standards.json", JSON.stringify({ findings: Number(ctx.variables.findings), worst }));
  ctx.variables.published = `reports/standards.md@${ctx.visit}`;
}
