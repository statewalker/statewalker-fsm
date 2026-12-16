// Handler of the Section process: Publish copies the accepted section and the reviewer's remaining
// notes to the run's shared data, where the parent's Collect reads them.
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

export async function Publish(ctx: Ctx) {
  const index = ctx.variables.index as number;
  const text = (await ctx.files.read("section.md")) ?? "";
  await put(ctx, `sections/${index}.md`, text);
  await put(ctx, `sections/${index}.json`, JSON.stringify({ heading: ctx.variables.heading, notes: ctx.variables.notes ?? "" }));
  ctx.variables.published = `sections/${index}.md@${ctx.visit}`;
}
