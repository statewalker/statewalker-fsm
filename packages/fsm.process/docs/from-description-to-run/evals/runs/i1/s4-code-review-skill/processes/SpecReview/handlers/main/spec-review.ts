type Ctx = {
  variables: Record<string, any>;
  files: { read(p: string): Promise<string | undefined> };
  shared: { write(p: string, c: string): Promise<string> };
};
// Returns the report to the parent: a child's own files do not reach it, the shared data does.
export async function PublishSpec(ctx: Ctx) {
  const report = await ctx.files.read("spec.md");
  if (report === undefined) return;
  await ctx.shared.write("reviews/spec.md", report);
  ctx.variables.specPath = "reviews/spec.md";
}
