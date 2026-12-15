// Section's handler: the child's result goes to the run's shared data (the parent reads it there).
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

export async function Publish(ctx: Ctx) {
  const slot = ctx.variables.slot;
  const put = async (path: string, text: string) => {
    const old = await ctx.shared.read(path);
    if (old?.content !== text) await ctx.shared.write(path, text, old ? { version: old.version } : undefined);
  };
  await put(`sections/${slot}.md`, (await ctx.files.read("section.md")) ?? "");
  await put(`notes/${slot}.md`, String(ctx.variables.keptNotes ?? ""));
  ctx.variables.published = `sections/${slot}.md@${ctx.visit}`;
}
