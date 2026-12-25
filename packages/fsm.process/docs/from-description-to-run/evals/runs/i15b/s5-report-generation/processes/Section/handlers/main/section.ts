type Ctx = {
  variables: Record<string, any>;
  visit: number;
  files: { read(p: string): Promise<string | undefined> };
  shared: {
    read(p: string): Promise<{ content: string; version: string } | undefined>;
    write(p: string, c: string, o?: { version?: string }): Promise<string>;
  };
};

async function share(ctx: Ctx, path: string, text: string) {
  const old = await ctx.shared.read(path);
  if (old?.content !== text) await ctx.shared.write(path, text, old ? { version: old.version } : undefined);
}

export async function Publish(ctx: Ctx) {
  const sec = ctx.variables.section as { index: number; heading: string };
  const notes = (ctx.variables.remainingNotes as string[] | undefined) ?? [];
  const text = (await ctx.files.read("section.md")) ?? "";
  const path = `sections/${sec.index}.md`;
  await share(ctx, path, text);
  await share(ctx, `sections/${sec.index}.json`, JSON.stringify({ heading: sec.heading, notes, asIs: notes.length > 0 }));
  ctx.variables.published = `${path}@${ctx.visit}`;
}
