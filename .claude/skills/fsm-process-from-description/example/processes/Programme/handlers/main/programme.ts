// Programme's handlers.
type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  files: { write(p: string, c: string): Promise<void> };
  shared: { read(p: string): Promise<Shared | undefined> };
  form(id: string, o?: { message?: string; default?: unknown }): unknown;
  spawn(key: string, r: { process: string; parameters?: Record<string, unknown> }): unknown;
};

export function Lineup(ctx: Ctx) {
  ctx.form("talks");
}
// One child per item under a key per item and round (the state's visit); a later visit spawns only the items with no
// result in the shared data (a redone one: a new instance with no reason, so pass it as a parameter).
export async function Summaries(ctx: Ctx) {
  const items: string[] = ctx.variables.items ?? [];
  const keys: string[] = [];
  for (const [i, title] of items.entries()) {
    if (await ctx.shared.read(`notes/${i + 1}.md`)) continue;
    keys.push(`notes-${i + 1}-r${ctx.visit}`);
    ctx.spawn(keys[keys.length - 1], {
      process: "Notes",
      parameters: { slot: i + 1, title, notesDir: ctx.variables.notesDir },
    });
  }
  ctx.variables.pending = keys; // the join expects only the keys spawned
}
// A later code state (a handler, not a trigger) reads the children's results from the shared data.
export async function Compose(ctx: Ctx) {
  const items: string[] = ctx.variables.items ?? [];
  const parts = await Promise.all(
    items.map(
      async (t, i) => `## ${t}\n\n${(await ctx.shared.read(`notes/${i + 1}.md`))?.content ?? ""}`,
    ),
  );
  await ctx.files.write("programme.md", `# Programme\n\n${parts.join("\n\n")}\n`);
}
