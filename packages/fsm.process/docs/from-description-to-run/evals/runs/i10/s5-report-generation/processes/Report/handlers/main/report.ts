// Report's handlers: the requester's forms, the spawn of one Section per section to write, and the
// code that joins the accepted sections and assembles the report.
type Shared = { content: string; version: string };
type Plan = { title: string; sections: { heading: string; bullets: string[] }[] };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  previousReason?: string;
  files: { read(p: string): Promise<string | undefined>; write(p: string, c: string): Promise<void>; exists(p: string): Promise<boolean> };
  shared: { read(p: string): Promise<Shared | undefined>; write(p: string, c: string, o?: { version?: string }): Promise<string> };
  form(
    id: string,
    overrides?: { message?: string; default?: Record<string, unknown>; display?: { kind: "file"; path: string; label?: string } },
  ): unknown;
  spawn(key: string, r: { process: string; parameters?: Record<string, unknown> }): unknown;
};

const NO_NOTES = "No reviewer notes remain.\n";

export function Brief(ctx: Ctx) {
  const note = ctx.variables.briefNote as string | undefined;
  ctx.form("brief", {
    default: ctx.variables.briefAnswer,
    ...(note
      ? { message: `${note} What should the report be about? Give the subject, the audience, and up to eight questions, one per line.` }
      : {}),
  });
}

export function ApproveOutline(ctx: Ctx) {
  const note = ctx.variables.outlineNote as string | undefined;
  ctx.form("outlineReview", {
    ...(note ? { message: `${note} Approve the outline, or send it back with comments.` } : {}),
    display: { kind: "file", path: "outline.md", label: "The proposed outline" },
  });
}

export async function Write(ctx: Ctx) {
  const plan = ctx.variables.plan as Plan;
  const audience = ctx.variables.brief?.audience ?? "";
  const all = plan.sections.map((_, i) => i + 1);
  const redo = (ctx.variables.redo as number[] | undefined) ?? [];
  const indices = ctx.visit > 1 && redo.length ? redo : all;
  const keys: string[] = [];
  for (const i of indices) {
    const s = plan.sections[i - 1];
    const again = ctx.visit > 1;
    const previous = again ? ((await ctx.shared.read(`sections/${i}.md`))?.content ?? "") : "";
    const key = `section-${i}-r${ctx.visit}`;
    ctx.spawn(key, {
      process: "Section",
      parameters: {
        index: i,
        title: plan.title,
        heading: s.heading,
        bullets: s.bullets.join("\n"),
        audience,
        changes: again ? String(ctx.variables.changeRequest ?? "") : "",
        previous,
      },
    });
    keys.push(key);
  }
  ctx.variables.pending = keys;
}

export async function Collect(ctx: Ctx) {
  const plan = ctx.variables.plan as Plan;
  const body: string[] = [];
  const notes: string[] = [];
  for (let i = 1; i <= plan.sections.length; i++) {
    const heading = plan.sections[i - 1].heading;
    const text = (await ctx.shared.read(`sections/${i}.md`))?.content ?? "";
    body.push(`## ${i}. ${heading}\n\n${text.trim()}\n`);
    const meta = (await ctx.shared.read(`sections/${i}.json`))?.content;
    const n = meta ? String(JSON.parse(meta).notes ?? "").trim() : "";
    if (n) notes.push(`### ${i}. ${heading}\n\n${n}\n`);
  }
  await ctx.files.write("body.md", body.join("\n"));
  await ctx.files.write("notes.md", notes.length ? notes.join("\n") : NO_NOTES);
  ctx.variables.notesCount = notes.length;
}

export async function Assemble(ctx: Ctx) {
  const plan = ctx.variables.plan as Plan;
  const intro = ((await ctx.files.read("intro.md")) ?? "").trim();
  const body = ((await ctx.files.read("body.md")) ?? "").trim();
  const conclusion = ((await ctx.files.read("conclusion.md")) ?? "").trim();
  const parts = [`# ${plan.title}`, `## Introduction\n\n${intro}`, body, `## Conclusion\n\n${conclusion}`];
  if ((ctx.variables.notesCount ?? 0) > 0) {
    const notes = ((await ctx.files.read("notes.md")) ?? "").trim();
    parts.push(`## Appendix: remaining reviewer notes\n\n${notes}`);
  }
  await ctx.files.write("report.md", `${parts.join("\n\n")}\n`);
  ctx.variables.assembledAt = ctx.visit;
}

export function FinalApproval(ctx: Ctx) {
  const note = ctx.variables.finalNote as string | undefined;
  ctx.form("final", {
    ...(note ? { message: `${note} Approve the report, or ask for changes to named sections.` } : {}),
    display: { kind: "file", path: "report.md", label: "The report" },
  });
}
