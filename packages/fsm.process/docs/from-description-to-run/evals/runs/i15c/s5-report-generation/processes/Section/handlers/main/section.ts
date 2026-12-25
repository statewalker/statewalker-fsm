// Section's handler: the last state copies the accepted text and the remaining notes to the shared data.
type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  files: { read(p: string): Promise<string | undefined> };
  shared: { read(p: string): Promise<Shared | undefined>; write(p: string, c: string, o?: { version?: string }): Promise<string> };
};

async function put(ctx: Ctx, path: string, text: string) {
  const old = await ctx.shared.read(path); // an existing file is overwritten only with its current version
  if (old?.content !== text) await ctx.shared.write(path, text, old ? { version: old.version } : undefined);
}

export async function Publish(ctx: Ctx) {
  const n = ctx.variables.index;
  await put(ctx, `sections/${n}.md`, (await ctx.files.read("draft.md")) ?? "");
  await put(ctx, `sections/${n}.notes.md`, String(ctx.variables.keptNotes ?? ""));
  ctx.variables.published = `sections/${n}.md@${ctx.visit}`;
}
