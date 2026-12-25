// Section's handler: the accepted section and its remaining notes to the run's shared data.
type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  files: { read(p: string): Promise<string | undefined> };
  shared: { read(p: string): Promise<Shared | undefined>; write(p: string, c: string, o?: { version?: string }): Promise<string> };
};

async function share(shared: Ctx["shared"], path: string, content: string) {
  const old = await shared.read(path);
  if (old?.content === content) return;
  await shared.write(path, content, old ? { version: old.version } : undefined);
}

export async function Publish(ctx: Ctx) {
  const slot = ctx.variables.slot as number;
  const text = (await ctx.files.read("section.md")) ?? "";
  await share(ctx.shared, `sections/${slot}.md`, text);
  const meta = { slot, heading: ctx.variables.heading, fixes: ctx.variables.fixes ?? 0, notes: ctx.variables.keptNotes ?? "" };
  await share(ctx.shared, `sections/${slot}.json`, JSON.stringify(meta));
  ctx.variables.published = `sections/${slot}.md@${ctx.visit}`;
}
