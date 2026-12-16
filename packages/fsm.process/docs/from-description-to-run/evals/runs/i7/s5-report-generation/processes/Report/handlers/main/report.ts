// Handlers of the Report process: the requester's forms, the fan-out of Section writers,
// and the two code states that join the sections and assemble report.md.
type Shared = { content: string; version: string };
type Section = { heading: string; bullets: string[] };
type Outline = { title: string; sections: Section[] };
type Brief = { subject: string; audience: string; questions: string[] };
type Note = { index: number; heading: string; notes: string };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  previousReason?: string;
  files: { read(p: string): Promise<string | undefined>; write(p: string, c: string): Promise<void>; exists(p: string): Promise<boolean> };
  shared: { read(p: string): Promise<Shared | undefined>; write(p: string, c: string, o?: { version?: string }): Promise<string> };
  form(id: string, overrides?: { message?: string; default?: Record<string, unknown>; display?: { kind: "file"; path: string; label?: string } }): unknown;
  show(key: string, content: string): void;
  spawn(key: string, r: { process: string; parameters?: Record<string, unknown> }): unknown;
};

const withNote = (note: string | undefined, message: string) => (note ? `${note} ${message}` : message);

export function Brief(ctx: Ctx) {
  ctx.form("brief", { message: withNote(ctx.variables.briefNote, "What report do you need? Up to eight questions, one per line.") });
}

export async function ReviewOutline(ctx: Ctx) {
  const outline = ctx.variables.outline as Outline;
  const text = [
    `# ${outline.title}`,
    "",
    ...outline.sections.flatMap((s, i) => [`## ${i + 1}. ${s.heading}`, "", ...s.bullets.map((b) => `- ${b}`), ""]),
  ].join("\n");
  await ctx.files.write("outline.md", text);
  ctx.form("outlineReview", {
    message: withNote(ctx.variables.reviewNote, "Approve the outline, or send it back with comments."),
    display: { kind: "file", path: "outline.md", label: "The outline" },
  });
}

export async function Write(ctx: Ctx) {
  const outline = ctx.variables.outline as Outline;
  const brief = ctx.variables.brief as Brief;
  const redo = (ctx.variables.redo ?? []) as number[];
  const keys: string[] = [];
  for (const index of redo) {
    const section = outline.sections[index - 1];
    const previous = await ctx.shared.read(`sections/${index}.md`);
    const key = `section-${index}-r${ctx.visit}`;
    ctx.spawn(key, {
      process: "Section",
      parameters: {
        index,
        heading: section.heading,
        bullets: section.bullets,
        subject: brief.subject,
        audience: brief.audience,
        previousText: previous?.content ?? "",
        requestComments: ctx.variables.requestComments ?? "",
        draftAttempt: 1,
      },
    });
    keys.push(key);
  }
  ctx.variables.pending = keys;
}

export async function Collect(ctx: Ctx) {
  const outline = ctx.variables.outline as Outline;
  const parts: string[] = [];
  const notes: Note[] = [];
  for (const [i, section] of outline.sections.entries()) {
    const index = i + 1;
    const text = (await ctx.shared.read(`sections/${index}.md`))?.content ?? "";
    const meta = JSON.parse((await ctx.shared.read(`sections/${index}.json`))?.content ?? "{}") as { notes?: string };
    parts.push(`## ${section.heading}\n\n${text.trim()}\n`);
    if (meta.notes?.trim()) notes.push({ index, heading: section.heading, notes: meta.notes.trim() });
  }
  await ctx.files.write("body.md", parts.join("\n"));
  ctx.variables.notes = notes;
  ctx.variables.collectedVisit = ctx.visit;
}

export async function Assemble(ctx: Ctx) {
  const outline = ctx.variables.outline as Outline;
  const notes = (ctx.variables.notes ?? []) as Note[];
  const intro = ((await ctx.files.read("intro.md")) ?? "").trim();
  const body = ((await ctx.files.read("body.md")) ?? "").trim();
  const conclusion = ((await ctx.files.read("conclusion.md")) ?? "").trim();
  const appendix = notes.length
    ? [
        "",
        "## Appendix: reviewer notes",
        "",
        ...notes.flatMap((n) => [`### ${n.heading}`, "", ...n.notes.split("\n").map((l) => `- ${l.replace(/^[-*]\s*/, "")}`), ""]),
      ]
    : [];
  const report = [`# ${outline.title}`, "", "## Introduction", "", intro, "", body, "", "## Conclusion", "", conclusion, ...appendix, ""].join("\n");
  await ctx.files.write("report.md", report);
  ctx.variables.assembledVisit = ctx.visit;
}

export function FinalReview(ctx: Ctx) {
  ctx.form("final", {
    message: withNote(ctx.variables.finalNote, "Approve the report, or ask for changes to named sections (numbers or headings) with comments."),
    display: { kind: "file", path: "report.md", label: "The report" },
  });
}
