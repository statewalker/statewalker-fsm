// Report's handlers: people's steps open their forms; code states join the report. Set values, never increment.
type Shared = { content: string; version: string };
type Plan = { title: string; sections: { question: number; heading: string; bullets: string[] }[] };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  previousReason?: string;
  files: { read(p: string): Promise<string | undefined>; write(p: string, c: string): Promise<void> };
  shared: { read(p: string): Promise<Shared | undefined> };
  form(id: string, o?: { message?: string; default?: Record<string, unknown>; display?: { kind: "file"; path: string; label?: string } }): unknown;
  spawn(key: string, r: { process: string; parameters?: Record<string, unknown> }): unknown;
};

const renderOutline = (p: Plan) =>
  `# ${p.title}\n\n` + p.sections.map((s) => `${s.question}. ${s.heading}\n` + s.bullets.map((b) => `   - ${b}`).join("\n")).join("\n");

export function Brief(ctx: Ctx) {
  const b = ctx.variables.brief;
  const def = b ? { subject: b.subject, audience: b.audience, questions: (ctx.variables.questions ?? []).join("\n") } : undefined;
  ctx.form("brief", { default: def, message: ctx.variables.note || undefined });
}

// The form shows the outline it asks about.
export function OutlineReview(ctx: Ctx) {
  const plan = ctx.variables.outlinePlan as Plan;
  ctx.form("outline", { message: `Approve the outline, or send it back with comments:\n\n${renderOutline(plan)}` });
}

// One child per section to write this round, under a fixed key per section and round (round = this state's visit).
export async function Sections(ctx: Ctx) {
  const plan = ctx.variables.outlinePlan as Plan;
  const redo: number[] = ctx.variables.redo ?? [];
  const brief = ctx.variables.brief ?? {};
  const later = ctx.visit > 1;
  const keys: string[] = [];
  for (const n of redo) {
    const s = plan.sections.find((x) => x.question === n);
    if (!s) continue;
    const key = `section-${n}-r${ctx.visit}`;
    const parameters: Record<string, unknown> = {
      index: n,
      question: (ctx.variables.questions ?? [])[n - 1] ?? s.heading,
      heading: s.heading,
      bullets: s.bullets.map((b) => `- ${b}`).join("\n"),
      subject: brief.subject,
      audience: brief.audience,
    };
    if (later) {
      parameters.changeRequest = ctx.variables.changeRequest ?? "";
      parameters.previous = (await ctx.shared.read(`sections/${n}.md`))?.content ?? "";
    }
    ctx.spawn(key, { process: "Section", parameters });
    keys.push(key);
  }
  ctx.variables.pending = keys;
}

// The accepted sections in outline order under the title; remaining notes gathered for the appendix.
export async function Collect(ctx: Ctx) {
  const plan = ctx.variables.outlinePlan as Plan;
  const parts: string[] = [];
  const reviewNotes: { heading: string; notes: string }[] = [];
  for (const s of plan.sections) {
    const text = (await ctx.shared.read(`sections/${s.question}.md`))?.content ?? "";
    parts.push(`## ${s.heading}\n\n${text.trim()}\n`);
    const notes = ((await ctx.shared.read(`notes/${s.question}.md`))?.content ?? "").trim();
    if (notes) reviewNotes.push({ heading: s.heading, notes });
  }
  await ctx.files.write("body.md", `# ${plan.title}\n\n${parts.join("\n")}`);
  ctx.variables.reviewNotes = reviewNotes;
}

export async function Assemble(ctx: Ctx) {
  const plan = ctx.variables.outlinePlan as Plan;
  const body = (await ctx.files.read("body.md")) ?? "";
  const sections = body.replace(/^# .*\n+/, "").trim();
  const intro = ((await ctx.files.read("introduction.md")) ?? "").trim();
  const conclusion = ((await ctx.files.read("conclusion.md")) ?? "").trim();
  const notes: { heading: string; notes: string }[] = ctx.variables.reviewNotes ?? [];
  let out = `# ${plan.title}\n\n## Introduction\n\n${intro}\n\n${sections}\n\n## Conclusion\n\n${conclusion}\n`;
  if (notes.length) out += `\n## Appendix: reviewer notes\n\n` + notes.map((n) => `### ${n.heading}\n\n${n.notes}\n`).join("\n");
  await ctx.files.write("report.md", out);
}

// The form shows the report it asks about; a re-ask names the sections it could not find.
export function FinalReview(ctx: Ctx) {
  ctx.form("final", { message: ctx.variables.finalNote || undefined, display: { kind: "file", path: "report.md", label: "The report" } });
}
