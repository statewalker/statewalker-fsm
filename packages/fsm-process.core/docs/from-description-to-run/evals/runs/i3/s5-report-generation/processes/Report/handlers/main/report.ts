// The Report process's handlers: forms for the requester, the fan-out of sections, and the code
// that joins the report. Handlers set values (never increment) and spawn under fixed keys.
type Shared = { content: string; version: string };
type Outline = { title: string; sections: { heading: string; bullets: string[] }[] };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  previousReason?: string;
  files: {
    read(p: string): Promise<string | undefined>;
    write(p: string, c: string): Promise<void>;
    exists(p: string): Promise<boolean>;
  };
  shared: {
    read(p: string): Promise<Shared | undefined>;
    write(p: string, c: string, o?: { version?: string }): Promise<string>;
  };
  form(
    id: string,
    overrides?: { message?: string; display?: { kind: "file"; path: string; label?: string } },
  ): unknown;
  spawn(key: string, r: { process: string; parameters?: Record<string, unknown> }): unknown;
};

const withReason = (message: string, reason?: string) => (reason ? `${reason}\n\n${message}` : message);

export function Brief(ctx: Ctx) {
  ctx.form("brief", { message: withReason("What should the report be about?", ctx.previousReason) });
}

export function Approve(ctx: Ctx) {
  const title = (ctx.variables.outline as Outline | undefined)?.title ?? "the outline";
  ctx.form("outline", {
    message: `Approve the outline "${title}", or send it back with comments?`,
    display: { kind: "file", path: "outline.md", label: "The outline" },
  });
}

// One Section child per section of this round: all of them the first time, only the named ones
// after a change request. Keys carry the visit, so a rewrite starts new children.
export async function Sections(ctx: Ctx) {
  const outline = ctx.variables.outline as Outline | undefined;
  const brief = ctx.variables.brief as { subject: string; audience: string } | undefined;
  if (!outline || !brief) return;
  const redo = ctx.variables.redo as number[] | undefined;
  const slots = redo?.length ? redo : outline.sections.map((_, i) => i + 1);
  const keys: string[] = [];
  for (const slot of slots) {
    const section = outline.sections[slot - 1];
    if (!section) continue;
    const parameters: Record<string, unknown> = {
      slot,
      subject: brief.subject,
      audience: brief.audience,
      heading: section.heading,
      bullets: section.bullets.join("\n"),
    };
    if (redo?.length) {
      parameters.request = ctx.variables.changeRequest ?? "";
      parameters.previous = (await ctx.shared.read(`sections/${slot}.md`))?.content ?? "";
    }
    const key = `section-${slot}-v${ctx.visit}`;
    ctx.spawn(key, { process: "Section", parameters });
    keys.push(key);
  }
  ctx.variables.pending = keys;
}

// The accepted sections in outline order, and the remaining reviewer notes as an appendix.
export async function Collect(ctx: Ctx) {
  const outline = ctx.variables.outline as Outline | undefined;
  if (!outline) return;
  const body: string[] = [];
  const notes: string[] = [];
  for (const [i, section] of outline.sections.entries()) {
    const text = (await ctx.shared.read(`sections/${i + 1}.md`))?.content ?? "";
    body.push(`## ${i + 1}. ${section.heading}\n\n${text.trim()}\n`);
    const note = ((await ctx.shared.read(`notes/${i + 1}.md`))?.content ?? "").trim();
    if (note) notes.push(`### ${i + 1}. ${section.heading}\n\n${note}\n`);
  }
  await ctx.files.write("body.md", body.join("\n"));
  await ctx.files.write("appendix.md", notes.length ? notes.join("\n") : "No remaining reviewer notes.\n");
  ctx.variables.collectedVisit = ctx.visit;
}

export async function Join(ctx: Ctx) {
  const outline = ctx.variables.outline as Outline | undefined;
  const part = async (p: string) => ((await ctx.files.read(p)) ?? "").trim();
  const report = [
    `# ${outline?.title ?? "Report"}`,
    `## Introduction\n\n${await part("intro.md")}`,
    await part("body.md"),
    `## Conclusion\n\n${await part("conclusion.md")}`,
    `## Appendix: remaining reviewer notes\n\n${await part("appendix.md")}`,
  ].join("\n\n");
  await ctx.files.write("report.md", `${report}\n`);
  ctx.variables.joinedVisit = ctx.visit;
}

export function Final(ctx: Ctx) {
  ctx.form("final", {
    message: withReason("Approve the report, or ask for changes to named sections?", ctx.previousReason),
    display: { kind: "file", path: "report.md", label: "The report" },
  });
}
