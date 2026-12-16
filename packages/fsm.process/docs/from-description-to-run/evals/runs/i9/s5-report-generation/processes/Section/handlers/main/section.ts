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

async function put(ctx: Ctx, path: string, content: string) {
  const old = await ctx.shared.read(path);
  if (old?.content !== content) await ctx.shared.write(path, content, old ? { version: old.version } : undefined);
}

// The accepted section and its remaining notes, to the run's shared data.
export async function Publish(ctx: Ctx) {
  const index = ctx.variables.index;
  const text = (await ctx.files.read("section.md")) ?? "";
  await put(ctx, `sections/${index}.md`, text);
  await put(ctx, `sections/${index}.json`, JSON.stringify({ heading: ctx.variables.heading, notes: ctx.variables.remainingNotes ?? "" }));
  ctx.variables.published = `sections/${index}.md@${ctx.visit}`;
}
