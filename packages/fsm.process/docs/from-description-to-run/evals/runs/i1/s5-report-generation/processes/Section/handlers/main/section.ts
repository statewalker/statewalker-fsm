// Section handlers. KeepSection hands the result to the parent through the run's shared data.
type Ctx = {
  variables: Record<string, any>;
  files: { read(p: string): Promise<string | undefined>; write(p: string, c: string): Promise<void> };
  shared: {
    read(p: string): Promise<{ content: string; version: string } | undefined>;
    write(p: string, c: string, o?: { version?: string }): Promise<string>;
  };
};

export async function KeepSection(ctx: Ctx) {
  const index = ctx.variables.index as number;
  const section = (await ctx.files.read("section.md")) ?? "";
  // Accepted: no remaining notes. Accepted as it is after two rounds: keep the last notes.
  const notes = ctx.variables.verdict === "fix" ? ((await ctx.files.read("notes.md")) ?? "") : "";
  // A reworked section overwrites its earlier version: a shared write must name the version it replaces.
  const put = async (path: string, content: string) => {
    const current = await ctx.shared.read(path);
    await ctx.shared.write(path, content, current ? { version: current.version } : undefined);
    return path;
  };
  await put(`report/notes/${index}.md`, notes);
  ctx.variables.keptPath = await put(`report/sections/${index}.md`, section);
}
