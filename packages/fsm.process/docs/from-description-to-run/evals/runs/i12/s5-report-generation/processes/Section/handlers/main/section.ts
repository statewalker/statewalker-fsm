// Section's handler: Publish shares the accepted section and its remaining notes with the report.
type Shared = {
  read(p: string): Promise<{ content: string; version: string } | undefined>;
  write(p: string, c: string, o?: { version?: string }): Promise<string>;
};
type Ctx = {
  visit: number;
  variables: Record<string, any>;
  files: { read(p: string): Promise<string | undefined> };
  shared: Shared;
};

async function share(shared: Shared, path: string, content: string) {
  const now = await shared.read(path);
  if (now?.content === content) return;
  await shared.write(path, content, now ? { version: now.version } : undefined);
}

export async function Publish(ctx: Ctx) {
  const n = ctx.variables.index as number;
  const text = (await ctx.files.read("section.md")) ?? "";
  await share(ctx.shared, `sections/${n}.md`, text);
  await share(ctx.shared, `sections/${n}.json`, JSON.stringify({ index: n, heading: ctx.variables.heading, notes: ctx.variables.remainingNotes ?? "" }));
  ctx.variables.published = `sections/${n}.md@${ctx.visit}`;
}
