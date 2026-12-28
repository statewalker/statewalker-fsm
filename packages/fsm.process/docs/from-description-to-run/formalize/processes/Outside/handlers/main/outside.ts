// Outside's handlers: the parent's texts in, the checked result out through the shared data.
type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  enteredReason?: string;
  previousReason?: string;
  files: {
    read(p: string): Promise<string | undefined>;
    write(p: string, c: string): Promise<void>;
  };
  shared: {
    read(p: string): Promise<Shared | undefined>;
    write(p: string, c: string, o?: { version?: string }): Promise<string>;
  };
};
// Read first: an existing shared file is overwritten only with its current version.
async function share(ctx: Ctx, path: string, text: string) {
  const old = await ctx.shared.read(path);
  if (old?.content !== text)
    await ctx.shared.write(path, text, old ? { version: old.version } : undefined);
}

export async function Prepare(ctx: Ctx) {
  if (ctx.variables.previous)
    await ctx.files.write("previous.json", `${JSON.stringify(ctx.variables.previous, null, 2)}\n`); // a later round: the last result and why
  await ctx.files.write("source.md", ctx.variables.sourceText ?? "");
  await ctx.files.write("model/inventory.json", ctx.variables.inventory ?? "{}");
  await ctx.files.write("model/answers.json", ctx.variables.answers ?? "[]");
}
export async function Publish(ctx: Ctx) {
  await share(ctx, "model/outside.json", (await ctx.files.read("model/outside.json")) ?? "");
  ctx.variables.published = "model/outside.json@" + ctx.variables.round;
}
export async function Stopped(ctx: Ctx) {
  const reason = ctx.enteredReason ?? ctx.previousReason ?? "the check failed three times";
  await share(ctx, "failures/outside.md", reason);
  ctx.variables.stopped = reason;
}
