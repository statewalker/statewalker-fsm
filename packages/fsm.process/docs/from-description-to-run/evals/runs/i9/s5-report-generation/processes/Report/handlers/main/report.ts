type Shared = { content: string; version: string };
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
    overrides?: {
      message?: string;
      default?: Record<string, unknown>;
      display?: { kind: "file"; path: string; label?: string };
    },
  ): unknown;
  spawn(key: string, r: { process: string; parameters?: Record<string, unknown> }): unknown;
};
type Plan = { title: string; sections: { heading: string; bullets: string[] }[] };
type Collected = { index: number; heading: string; text: string; notes: string };

export function Brief(ctx: Ctx) {
  const v = ctx.variables.brief;
  ctx.form("brief", {
    ...(ctx.variables.briefNote ? { message: ctx.variables.briefNote } : {}),
    ...(v ? { default: { subject: v.subject, audience: v.audience, questions: v.questions.join("\n") } } : {}),
  });
}

export function ApproveOutline(ctx: Ctx) {
  ctx.form("outlineReview", {
    ...(ctx.variables.outlineNote ? { message: ctx.variables.outlineNote } : {}),
    display: { kind: "file", path: "outline.md", label: "The proposed outline" },
  });
}

// One Section child per section of this round: every section first, then only the named ones.
export async function Sections(ctx: Ctx) {
  const plan = ctx.variables.plan as Plan;
  const brief = ctx.variables.brief;
  const all = plan.sections.map((_, i) => i + 1);
  const redo = ctx.visit > 1 && Array.isArray(ctx.variables.toWrite);
  const indexes: number[] = redo ? ctx.variables.toWrite : all;
  const keys: string[] = [];
  for (const index of indexes) {
    const s = plan.sections[index - 1];
    const key = `section-${index}-r${ctx.visit}`;
    const parameters: Record<string, unknown> = {
      index,
      heading: s.heading,
      bullets: s.bullets.join("\n"),
      question: brief.questions[index - 1] ?? "",
      audience: brief.audience,
      subject: brief.subject,
      title: plan.title,
    };
    if (redo) {
      const previous = await ctx.shared.read(`sections/${index}.md`);
      parameters.previous = previous?.content ?? "";
      parameters.changes = ctx.variables.changeRequest ?? "";
    }
    ctx.spawn(key, { process: "Section", parameters });
    keys.push(key);
  }
  ctx.variables.pending = keys;
}

// Every accepted section and its remaining notes, in outline order.
export async function Collect(ctx: Ctx) {
  const plan = ctx.variables.plan as Plan;
  const out: Collected[] = [];
  for (let i = 1; i <= plan.sections.length; i++) {
    const text = (await ctx.shared.read(`sections/${i}.md`))?.content ?? "";
    const meta = (await ctx.shared.read(`sections/${i}.json`))?.content;
    const notes = meta ? String(JSON.parse(meta).notes ?? "") : "";
    out.push({ index: i, heading: plan.sections[i - 1].heading, text: text.trim(), notes: notes.trim() });
  }
  ctx.variables.sections = out;
}

export async function Assemble(ctx: Ctx) {
  const plan = ctx.variables.plan as Plan;
  const sections = ctx.variables.sections as Collected[];
  const intro = ((await ctx.files.read("intro.md")) ?? "").trim();
  const conclusion = ((await ctx.files.read("conclusion.md")) ?? "").trim();
  const parts = [`# ${plan.title}`, `## Introduction\n\n${intro}`, ...sections.map((s) => s.text), `## Conclusion\n\n${conclusion}`];
  const noted = sections.filter((s) => s.notes);
  if (noted.length) {
    parts.push(
      [
        "## Appendix: remaining reviewer notes",
        ...noted.map((s) => `### ${s.index}. ${s.heading}\n\n${s.notes}`),
      ].join("\n\n"),
    );
  }
  await ctx.files.write("report.md", parts.join("\n\n") + "\n");
}

export function FinalApproval(ctx: Ctx) {
  ctx.form("final", {
    ...(ctx.variables.finalNote ? { message: ctx.variables.finalNote } : {}),
    display: { kind: "file", path: "report.md", label: "The report" },
  });
}
