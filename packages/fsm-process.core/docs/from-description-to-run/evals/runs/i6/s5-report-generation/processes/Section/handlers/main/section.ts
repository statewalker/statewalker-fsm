// Section's handler: the accepted section, and the reviewer's remaining notes when the section was
// accepted after two rounds of fixes, go to the run's shared data for the parent to assemble.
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
  const slot = ctx.variables.slot;
  const text = (await ctx.files.read("section.md")) ?? "";
  await put(ctx, `sections/${slot}.md`, text);
  const accepted = String(ctx.variables.verdict ?? "").trim().toLowerCase() === "accept";
  const notes = accepted ? "" : String(ctx.variables.notes ?? "").trim();
  const old = await ctx.shared.read(`notes/${slot}.md`);
  if (notes || old) await put(ctx, `notes/${slot}.md`, notes ? `${notes}\n` : "");
  ctx.variables.published = `sections/${slot}.md@${ctx.visit}`;
}
