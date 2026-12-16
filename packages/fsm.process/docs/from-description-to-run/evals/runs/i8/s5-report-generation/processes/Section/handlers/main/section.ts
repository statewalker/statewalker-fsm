// The Section process's handler: the accepted section and its remaining notes go to the run's shared data.
type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  files: { read(p: string): Promise<string | undefined> };
  shared: { read(p: string): Promise<Shared | undefined>; write(p: string, c: string, o?: { version?: string }): Promise<string> };
};

export async function Publish(ctx: Ctx) {
  const slot = ctx.variables.slot;
  const put = async (path: string, content: string) => {
    const old = await ctx.shared.read(path);
    if (old?.content !== content) await ctx.shared.write(path, content, old ? { version: old.version } : undefined);
  };
  await put(`sections/${slot}.md`, (await ctx.files.read("section.md")) ?? "");
  await put(`sections/${slot}.json`, JSON.stringify({ heading: ctx.variables.heading, notes: ctx.variables.remainingNotes ?? "" }));
  ctx.variables.published = `sections/${slot}.md@${ctx.visit}`;
}
