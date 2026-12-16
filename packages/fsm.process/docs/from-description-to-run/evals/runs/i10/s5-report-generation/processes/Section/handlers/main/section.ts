// Section's handler: the accepted text and the reviewer's remaining notes go to the run's shared data,
// where the parent report collects them.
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
  const i = ctx.variables.index as number;
  const text = (await ctx.files.read("section.md")) ?? "";
  await put(ctx, `sections/${i}.md`, text);
  const meta = { heading: ctx.variables.heading, notes: String(ctx.variables.remainingNotes ?? "") };
  await put(ctx, `sections/${i}.json`, JSON.stringify(meta, null, 2));
  ctx.variables.published = `sections/${i}.md@${ctx.visit}`;
}
