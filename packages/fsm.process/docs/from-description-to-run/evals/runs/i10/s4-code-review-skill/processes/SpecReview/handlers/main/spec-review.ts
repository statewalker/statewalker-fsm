// SpecReview handlers. SpecPublish copies the report and its count to the run's shared data, where the
// parent's Aggregate reads them (a child gives its parent only how it ended).
type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  files: { read(p: string): Promise<string | undefined> };
  shared: { read(p: string): Promise<Shared | undefined>; write(p: string, c: string, o?: { version?: string }): Promise<string> };
};

export async function SpecPublish(ctx: Ctx) {
  const text = (await ctx.files.read("spec-review.md")) ?? "";
  const meta = JSON.stringify(ctx.variables.result ?? {});
  for (const [path, content] of [["reviews/spec.md", text], ["reviews/spec.json", meta]]) {
    const old = await ctx.shared.read(path);
    if (old?.content !== content) await ctx.shared.write(path, content, old ? { version: old.version } : undefined);
  }
  ctx.variables.published = `reviews/spec.md@${ctx.visit}`;
}
