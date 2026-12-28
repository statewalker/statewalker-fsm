// Notes' handler: the child's last state copies its result to the shared data.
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
  const path = `notes/${ctx.variables.slot}.md`; // no leading / in ctx.files, ctx.shared and the chart
  const text = (await ctx.files.read("summary.md")) ?? "";
  const old = await ctx.shared.read(path); // read first: an existing file is overwritten only with its current version
  if (old?.content !== text)
    await ctx.shared.write(path, text, old ? { version: old.version } : undefined);
  ctx.variables.published = `${path}@${ctx.visit}`; // set, never increment
}
