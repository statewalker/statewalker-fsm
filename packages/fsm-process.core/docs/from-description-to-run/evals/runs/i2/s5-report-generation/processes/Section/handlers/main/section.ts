// The Section process's handler: its last state copies the accepted text and the reviewer's
// remaining notes to the run's shared data, where the parent's Collect reads them.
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

async function put(ctx: Ctx, path: string, text: string) {
  const old = await ctx.shared.read(path);
  if (old?.content !== text) await ctx.shared.write(path, text, old ? { version: old.version } : undefined);
}

export async function Publish(ctx: Ctx) {
  const slot = ctx.variables.slot;
  await put(ctx, `sections/${slot}.md`, (await ctx.files.read("section.md")) ?? "");
  await put(ctx, `notes/${slot}.md`, String(ctx.variables.remainingNotes ?? ""));
  ctx.variables.published = `sections/${slot}.md@${ctx.visit}`;
}
