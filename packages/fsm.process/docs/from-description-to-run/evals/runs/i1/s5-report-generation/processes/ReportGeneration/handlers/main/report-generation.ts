// ReportGeneration handlers: people's steps open their forms; code steps write their outputs.
// Every handler is idempotent (fixed keys, set values).
type Outline = { title: string; sections: { heading: string; bullets: string[] }[] };
type Ctx = {
  variables: Record<string, any>;
  files: { read(p: string): Promise<string | undefined>; write(p: string, c: string): Promise<void> };
  shared: { read(p: string): Promise<{ content: string } | undefined>; write(p: string, c: string): Promise<string> };
  form(id: string, overrides?: { message?: string; display?: { kind: "file"; path: string; label?: string } }): unknown;
  spawn(key: string, r: { process: string; parameters?: Record<string, unknown> }): unknown;
};

const sectionPath = (i: number) => `report/sections/${i}.md`;
const notesPath = (i: number) => `report/notes/${i}.md`;

export function Brief(ctx: Ctx) {
  ctx.form("brief");
}

export function ReviewOutline(ctx: Ctx) {
  ctx.form("outline", { display: { kind: "file", path: "outline.md", label: "The proposed outline" } });
}

export function Sections(ctx: Ctx) {
  const outline = ctx.variables.outline as Outline | undefined;
  if (!outline) return;
  const round = (ctx.variables.round as number | undefined) ?? 1;
  const redo = (ctx.variables.redo as number[] | undefined) ?? [];
  const indices = redo.length ? redo : outline.sections.map((_, i) => i + 1);
  const feedback = round > 1 ? String(ctx.variables.feedback ?? "") : "";
  const pending: string[] = [];
  for (const index of indices) {
    const s = outline.sections[index - 1];
    if (!s) continue;
    const key = `r${round}-section-${index}`;
    pending.push(key);
    ctx.spawn(key, {
      process: "Section",
      parameters: {
        index,
        heading: s.heading,
        bullets: s.bullets.join("\n"),
        audience: String(ctx.variables.brief?.audience ?? ""),
        title: outline.title,
        feedback,
      },
    });
  }
  ctx.variables.pending = pending;
}

export async function GatherSections(ctx: Ctx) {
  const outline = ctx.variables.outline as Outline | undefined;
  if (!outline) return;
  const body: string[] = [];
  const appendix: string[] = [];
  for (let i = 1; i <= outline.sections.length; i++) {
    const sec = await ctx.shared.read(sectionPath(i));
    body.push(sec?.content.trim() ?? `## ${outline.sections[i - 1].heading}\n\n(missing)`);
    const notes = (await ctx.shared.read(notesPath(i)))?.content.trim();
    if (notes) appendix.push(`### ${outline.sections[i - 1].heading}\n\n${notes}`);
  }
  await ctx.files.write("body.md", body.join("\n\n") + "\n");
  await ctx.files.write("appendix.md", (appendix.length ? appendix.join("\n\n") : "No remaining reviewer notes.") + "\n");
  ctx.variables.gatheredRound = ctx.variables.round ?? 1;
}

export async function JoinReport(ctx: Ctx) {
  const outline = ctx.variables.outline as Outline | undefined;
  if (!outline) return;
  const read = async (p: string) => ((await ctx.files.read(p)) ?? "").trim();
  const report = [
    `# ${outline.title}`,
    `## Introduction\n\n${await read("intro.md")}`,
    await read("body.md"),
    `## Conclusion\n\n${await read("conclusion.md")}`,
    `## Appendix: remaining reviewer notes\n\n${await read("appendix.md")}`,
  ].join("\n\n");
  await ctx.files.write("report.md", report + "\n");
  ctx.variables.reportRound = ctx.variables.round ?? 1;
}

export function FinalApproval(ctx: Ctx) {
  ctx.form("final", { display: { kind: "file", path: "report.md", label: "The report" } });
}
