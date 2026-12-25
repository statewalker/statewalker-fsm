// Section's handlers: Publish shares the accepted text and the remaining notes with the report.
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

async function share(ctx: Ctx, path: string, text: string) {
  const old = await ctx.shared.read(path);
  if (old?.content !== text) await ctx.shared.write(path, text, old ? { version: old.version } : undefined);
}

export async function Publish(ctx: Ctx) {
  const n = ctx.variables.number as number;
  const text = (await ctx.files.read("section.md")) ?? "";
  await share(ctx, `sections/${n}.md`, text);
  await share(
    ctx,
    `notes/${n}.json`,
    JSON.stringify({ number: n, heading: ctx.variables.heading, notes: ctx.variables.finalNotes ?? "" }),
  );
  ctx.variables.published = `sections/${n}.md@${ctx.visit}`;
}
