// Section's last state: share the accepted text and the remaining notes with the report.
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
  const text = (await ctx.files.read("section.md")) ?? "";
  await put(ctx, `sections/${slot}.md`, text);
  await put(ctx, `sections/${slot}.json`, JSON.stringify({ notes: String(ctx.variables.remainingNotes ?? "") }));
  ctx.variables.published = `sections/${slot}.md@${ctx.visit}`;
}
