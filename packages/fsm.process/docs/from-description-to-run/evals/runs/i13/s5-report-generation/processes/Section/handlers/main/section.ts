// Section's handler: Publish shares the accepted text and the reviewer's remaining notes with the
// report (shared sections/<slot>.md and .json). Draft and Review are agent states.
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

async function share(ctx: Ctx, path: string, content: string) {
  const old = await ctx.shared.read(path);
  if (old?.content === content) return;
  await ctx.shared.write(path, content, old ? { version: old.version } : undefined);
}

export async function Publish(ctx: Ctx) {
  const slot = ctx.variables.slot as number;
  const text = (await ctx.files.read("section.md")) ?? "";
  await share(ctx, `sections/${slot}.md`, text);
  await share(
    ctx,
    `sections/${slot}.json`,
    JSON.stringify({ slot, heading: ctx.variables.heading, notes: ctx.variables.keptNotes ?? "" }),
  );
  ctx.variables.published = `sections/${slot}.md`;
}
