// The child's last state copies its result to the shared data for the parent: the report and its count and worst.
type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  files: { read(p: string): Promise<string | undefined> };
  shared: { read(p: string): Promise<Shared | undefined>; write(p: string, c: string, o?: { version?: string }): Promise<string> };
};
const AXIS = "standards";

async function put(ctx: Ctx, path: string, text: string) {
  const old = await ctx.shared.read(path); // read first: overwrite only with the current version
  if (old?.content !== text) await ctx.shared.write(path, text, old ? { version: old.version } : undefined);
}

export async function Publish(ctx: Ctx) {
  const text = ((await ctx.files.read("findings.md")) ?? "").trim();
  const count = text.split("\n").filter((l) => /^- /.test(l.trim())).length;
  await put(ctx, `reports/${AXIS}.md`, `${text}\n`);
  await put(ctx, `reports/${AXIS}.json`, JSON.stringify({ count, worst: count ? String(ctx.variables.worst ?? "").trim() : "none" }));
  ctx.variables.published = `reports/${AXIS}.md@${ctx.visit}`;
}
