type Section = { heading: string; bullets: string[] };
type Outline = { title: string; sections: Section[] };
type Brief = { subject: string; audience: string; questions: string[] };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  previousReason?: string;
  files: { read(p: string): Promise<string | undefined>; write(p: string, c: string): Promise<void> };
  shared: { read(p: string): Promise<{ content: string; version: string } | undefined> };
  form(
    id: string,
    o?: { message?: string; default?: Record<string, unknown>; display?: { kind: "file"; path: string; label?: string } },
  ): unknown;
  spawn(key: string, r: { process: string; parameters?: Record<string, unknown> }): unknown;
};

export function Brief(ctx: Ctx) {
  const note = ctx.variables.briefNote;
  ctx.form("brief", { message: note ? `${note} What should the report be about? Give the subject, the audience, and up to eight questions, one per line.` : undefined });
}

const outlineText = (o: Outline) =>
  [`# ${o.title}`, "", ...o.sections.flatMap((s, i) => [`## ${i + 1}. ${s.heading}`, ...s.bullets.map((b) => `- ${b}`), ""])].join("\n");

export function ApproveOutline(ctx: Ctx) {
  const outline = ctx.variables.plan as Outline;
  const note = ctx.variables.outlineNote ? `${ctx.variables.outlineNote}\n\n` : "";
  ctx.form("outline", {
    message: `${note}Approve this outline, or reject it with comments to send it back.\n\n${outlineText(outline)}`,
  });
}

const sharedPath = (i: number) => `sections/${i}.md`;

export async function WriteSections(ctx: Ctx) {
  const outline = ctx.variables.plan as Outline;
  const brief = ctx.variables.brief as Brief;
  const toWrite = (ctx.variables.toWrite as number[]) ?? [];
  const round = (ctx.variables.round as number) ?? 1;
  const keys: string[] = [];
  for (const i of toWrite) {
    const s = outline.sections[i - 1];
    if (!s) continue;
    const key = `section-${i}-r${round}`;
    const parameters: Record<string, unknown> = {
      section: { index: i, heading: s.heading, bullets: s.bullets, question: brief.questions[i - 1] },
      subject: brief.subject,
      audience: brief.audience,
      title: outline.title,
    };
    if (round > 1) {
      const previous = (await ctx.shared.read(sharedPath(i)))?.content;
      if (previous) parameters.previous = previous;
      if (ctx.variables.changeRequest) parameters.changes = ctx.variables.changeRequest;
    }
    ctx.spawn(key, { process: "Section", parameters });
    keys.push(key);
  }
  ctx.variables.pending = keys;
}

export async function Collect(ctx: Ctx) {
  const outline = ctx.variables.plan as Outline;
  const parts: string[] = [];
  const appendix: { heading: string; notes: string[] }[] = [];
  for (let i = 1; i <= outline.sections.length; i++) {
    const text = (await ctx.shared.read(sharedPath(i)))?.content ?? `## ${outline.sections[i - 1].heading}\n\n_Missing._\n`;
    parts.push(text.trim());
    const meta = (await ctx.shared.read(`sections/${i}.json`))?.content;
    const notes: string[] = meta ? (JSON.parse(meta).notes ?? []) : [];
    if (notes.length) appendix.push({ heading: outline.sections[i - 1].heading, notes });
  }
  const body = `${parts.join("\n\n")}\n`;
  if ((await ctx.files.read("body.md")) !== body) await ctx.files.write("body.md", body);
  ctx.variables.appendix = appendix;
}

export async function Assemble(ctx: Ctx) {
  const outline = ctx.variables.plan as Outline;
  const body = (await ctx.files.read("body.md")) ?? "";
  const appendix = (ctx.variables.appendix as { heading: string; notes: string[] }[]) ?? [];
  const notes = appendix.length
    ? appendix.flatMap((a) => [`### ${a.heading}`, "", ...a.notes.map((n) => `- ${n.replace(/^-\s*/, "")}`), ""]).join("\n")
    : "No reviewer notes remain.\n";
  const report = [
    `# ${outline.title}`,
    "",
    "## Introduction",
    "",
    String(ctx.variables.introduction).trim(),
    "",
    body.trim(),
    "",
    "## Conclusion",
    "",
    String(ctx.variables.conclusion).trim(),
    "",
    "## Appendix: remaining reviewer notes",
    "",
    notes,
  ].join("\n");
  if ((await ctx.files.read("report.md")) !== report) await ctx.files.write("report.md", report);
}

export function FinalApproval(ctx: Ctx) {
  const note = ctx.variables.finalNote;
  ctx.form("report", {
    message: note ? `${note} Approve the report, or name the sections to change (headings or numbers, comma-separated) and say what to change.` : undefined,
    display: { kind: "file", path: "report.md", label: "The report" },
  });
}
