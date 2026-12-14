// The Report process's handlers: the forms, the spawn of the sections, and the code that assembles the report.
type Shared = { content: string; version: string };
type Outline = { title: string; sections: { heading: string; bullets: string[] }[] };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  previousReason?: string;
  files: { read(p: string): Promise<string | undefined>; write(p: string, c: string): Promise<void> };
  shared: { read(p: string): Promise<Shared | undefined> };
  form(
    id: string,
    overrides?: { message?: string; default?: Record<string, unknown>; display?: { kind: "file"; path: string; label?: string } },
  ): unknown;
  spawn(key: string, r: { process: string; parameters?: Record<string, unknown> }): unknown;
};

export function Brief(ctx: Ctx) {
  const why = ctx.previousReason ? ` ${ctx.previousReason}` : "";
  ctx.form("brief", { message: `What should the report be about?${why}` });
}

export function Approve(ctx: Ctx) {
  const outline = ctx.variables.outline as Outline | undefined;
  ctx.form("outlineReview", {
    message: `Approve the outline of "${outline?.title ?? "the report"}", or send it back with comments?`,
    display: { kind: "file", path: "outline.md", label: "The outline" },
  });
}

export async function Write(ctx: Ctx) {
  const outline = ctx.variables.outline as Outline | undefined;
  const brief = ctx.variables.brief ?? {};
  if (!outline) return;
  const all = outline.sections.map((_, i) => i + 1);
  const redo: number[] = ctx.variables.redo ?? all;
  const again = ctx.visit > 1;
  const keys: string[] = [];
  for (const slot of redo) {
    const s = outline.sections[slot - 1];
    if (!s) continue;
    const key = `section-${slot}-r${ctx.visit}`;
    const parameters: Record<string, unknown> = {
      slot,
      title: outline.title,
      heading: s.heading,
      bullets: s.bullets.join("\n"),
      subject: brief.subject,
      audience: brief.audience,
    };
    if (again) {
      parameters.previous = (await ctx.shared.read(`sections/${slot}.md`))?.content ?? "";
      parameters.changes = ctx.variables.changeRequest;
    }
    ctx.spawn(key, { process: "Section", parameters });
    keys.push(key);
  }
  ctx.variables.pending = keys;
}

export async function Gather(ctx: Ctx) {
  const outline = ctx.variables.outline as Outline;
  const body: string[] = [];
  const notes: string[] = [];
  for (const [i, s] of outline.sections.entries()) {
    const text = (await ctx.shared.read(`sections/${i + 1}.md`))?.content ?? "";
    body.push(`## ${i + 1}. ${s.heading}\n\n${text.trim()}\n`);
    const note = (await ctx.shared.read(`notes/${i + 1}.md`))?.content?.trim();
    if (note) notes.push(`### ${i + 1}. ${s.heading}\n\n${note}\n`);
  }
  await ctx.files.write("body.md", body.join("\n"));
  await ctx.files.write("appendix.md", notes.length ? notes.join("\n") : "No remaining reviewer notes.\n");
  ctx.variables.gathered = ctx.visit;
}

export async function Join(ctx: Ctx) {
  const outline = ctx.variables.outline as Outline;
  const part = async (p: string) => ((await ctx.files.read(p)) ?? "").trim();
  const report = [
    `# ${outline.title}`,
    `## Introduction\n\n${await part("intro.md")}`,
    await part("body.md"),
    `## Conclusion\n\n${await part("conclusion.md")}`,
    `## Appendix: remaining reviewer notes\n\n${await part("appendix.md")}`,
  ].join("\n\n");
  await ctx.files.write("report.md", `${report}\n`);
  ctx.variables.assembled = ctx.visit;
}

export function Final(ctx: Ctx) {
  const why = ctx.previousReason ? ` ${ctx.previousReason}` : "";
  ctx.form("final", {
    message: `Approve the report, or ask for changes to named sections?${why}`,
    display: { kind: "file", path: "report.md", label: "The report" },
  });
}
