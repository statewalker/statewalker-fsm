// Report's handlers: the requester's forms, the fan-out of Section children (all sections first,
// then only the named ones), and the assembly from the run's shared data.
type Shared = { content: string; version: string };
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
type Outline = { title: string; sections: { heading: string; bullets: string[] }[] };

function outlineOf(v: unknown): Outline {
  const o = typeof v === "string" ? JSON.parse(v) : v;
  return { title: String(o?.title ?? ""), sections: Array.isArray(o?.sections) ? o.sections : [] };
}

export function Brief(ctx: Ctx) {
  const why = ctx.previousReason;
  ctx.form("brief", {
    default: ctx.variables.briefAnswer,
    message: why ? `What should the report be about? ${why}` : "What should the report be about?",
  });
}

export function ApproveOutline(ctx: Ctx) {
  ctx.form("outline", {
    message: `Approve the outline "${outlineOf(ctx.variables.outline).title}", send it back with comments, or cancel?`,
    display: { kind: "file", path: "outline.md", label: "The outline" },
  });
}

export async function Sections(ctx: Ctx) {
  const outline = outlineOf(ctx.variables.outline);
  const brief = ctx.variables.brief ?? {};
  const all = outline.sections.map((_, i) => i + 1);
  const slots: number[] = ctx.visit === 1 ? all : (ctx.variables.redo ?? all);
  const keys: string[] = [];
  for (const slot of slots) {
    const s = outline.sections[slot - 1];
    const parameters: Record<string, unknown> = {
      slot,
      heading: String(s.heading),
      bullets: s.bullets.map(String).join("\n"),
      audience: String(brief.audience ?? ""),
      subject: String(brief.subject ?? ""),
    };
    if (ctx.visit > 1) {
      parameters.changes = String(ctx.variables.changeRequest ?? "");
      parameters.previous = (await ctx.shared.read(`sections/${slot}.md`))?.content ?? "";
    }
    const key = `section-${slot}-r${ctx.visit}`;
    ctx.spawn(key, { process: "Section", parameters });
    keys.push(key);
  }
  ctx.variables.pending = keys;
}

export async function Collect(ctx: Ctx) {
  const outline = outlineOf(ctx.variables.outline);
  const body: string[] = [];
  const notes: string[] = [];
  for (let i = 0; i < outline.sections.length; i++) {
    const text = (await ctx.shared.read(`sections/${i + 1}.md`))?.content ?? "";
    body.push(text.trim());
    const note = ((await ctx.shared.read(`notes/${i + 1}.md`))?.content ?? "").trim();
    if (note) notes.push(`### ${i + 1}. ${outline.sections[i].heading}\n\n${note}`);
  }
  await ctx.files.write("body.md", `${body.join("\n\n")}\n`);
  await ctx.files.write("appendix.md", notes.length ? `${notes.join("\n\n")}\n` : "");
  ctx.variables.collected = `round ${ctx.visit}`;
}

export async function Join(ctx: Ctx) {
  const outline = outlineOf(ctx.variables.outline);
  const intro = ((await ctx.files.read("intro.md")) ?? "").trim();
  const body = ((await ctx.files.read("body.md")) ?? "").trim();
  const conclusion = ((await ctx.files.read("conclusion.md")) ?? "").trim();
  const appendix = ((await ctx.files.read("appendix.md")) ?? "").trim();
  const parts = [`# ${outline.title}`, `## Introduction\n\n${intro}`, body, `## Conclusion\n\n${conclusion}`];
  if (appendix) parts.push(`## Appendix: remaining reviewer notes\n\n${appendix}`);
  await ctx.files.write("report.md", `${parts.join("\n\n")}\n`);
  ctx.variables.assembledRound = `round ${ctx.visit}`;
}

export function FinalApproval(ctx: Ctx) {
  const problem = ctx.variables.finalProblem;
  ctx.form("final", {
    message: problem ? `Approve the report? Your last answer could not be used: ${problem}` : "Approve the report?",
    display: { kind: "file", path: "report.md", label: "The report" },
  });
}
