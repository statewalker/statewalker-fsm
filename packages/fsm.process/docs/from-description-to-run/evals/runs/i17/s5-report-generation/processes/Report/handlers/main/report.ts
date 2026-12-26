// Report's handlers: forms, the fan-out, joining and composing. Set values, never increment; write only through ctx.
type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  previousReason?: string;
  files: { read(p: string): Promise<string | undefined>; write(p: string, c: string): Promise<void> };
  shared: { read(p: string): Promise<Shared | undefined> };
  form(id: string, o?: { message?: string; default?: Record<string, unknown>; display?: { kind: "file"; path: string; label?: string } }): unknown;
  spawn(key: string, r: { process: string; parameters?: Record<string, unknown> }): unknown;
};
type Section = { question: number; heading: string; bullets: string[] };
type Plan = { title: string; sections: Section[] };

export function Brief(ctx: Ctx) {
  const b = ctx.variables.brief;
  ctx.form("brief", {
    default: b ? { subject: b.subject, audience: b.audience, questions: b.questions.join("\n") } : undefined,
    message: ctx.variables.note || undefined,
  });
}

const renderOutline = (p: Plan) =>
  [`Title: ${p.title}`, ...p.sections.map((s) => `${s.question}. ${s.heading}\n${s.bullets.map((b) => `   - ${b}`).join("\n")}`)].join("\n");

// The approval shows the outline it asks about.
export function ApproveOutline(ctx: Ctx) {
  const p = ctx.variables.outlinePlan as Plan;
  ctx.form("outline", { message: `Approve the outline, or send it back with comments.\n\n${renderOutline(p)}` });
}

// One writer per section at the same time; on a later visit only the sections the requester named (redo),
// each passed its previous text and the change request (a redone child is a new instance with no reason).
export async function Sections(ctx: Ctx) {
  const plan = ctx.variables.outlinePlan as Plan;
  const brief = ctx.variables.brief;
  const redo: number[] = ctx.variables.redo ?? [];
  const keys: string[] = [];
  for (const s of plan.sections) {
    const n = s.question;
    const existing = await ctx.shared.read(`sections/${n}.md`);
    const again = redo.includes(n);
    if (existing && !again) continue;
    const key = `section-${n}-r${ctx.visit}`;
    keys.push(key);
    ctx.spawn(key, {
      process: "Section",
      parameters: {
        index: n,
        heading: s.heading,
        bullets: s.bullets,
        question: brief.questions[n - 1],
        audience: brief.audience,
        subject: brief.subject,
        title: plan.title,
        changeRequest: again ? String(ctx.variables.changeRequest ?? "") : "",
        previous: again ? (existing?.content ?? "") : "",
      },
    });
  }
  ctx.variables.pending = keys;
}

// Joined in outline order, whatever order the writers finished in.
export async function Join(ctx: Ctx) {
  const plan = ctx.variables.outlinePlan as Plan;
  const parts: string[] = [];
  const noteList: { section: number; heading: string; notes: string[] }[] = [];
  for (const s of plan.sections) {
    const text = (await ctx.shared.read(`sections/${s.question}.md`))?.content ?? "";
    parts.push(`## ${s.heading}\n\n${text.trim()}\n`);
    const notes = String((await ctx.shared.read(`sections/${s.question}.notes.md`))?.content ?? "")
      .split("\n")
      .map((l) => l.replace(/^\s*[-*]\s*/, "").trim())
      .filter(Boolean);
    if (notes.length) noteList.push({ section: s.question, heading: s.heading, notes });
  }
  await ctx.files.write("body.md", parts.join("\n"));
  ctx.variables.noteList = noteList;
}

export async function Compose(ctx: Ctx) {
  const plan = ctx.variables.outlinePlan as Plan;
  const intro = ((await ctx.files.read("introduction.md")) ?? "").trim();
  const body = ((await ctx.files.read("body.md")) ?? "").trim();
  const conclusion = ((await ctx.files.read("conclusion.md")) ?? "").trim();
  const noteList: { section: number; heading: string; notes: string[] }[] = ctx.variables.noteList ?? [];
  const parts = [`# ${plan.title}`, `## Introduction\n\n${intro}`, body, `## Conclusion\n\n${conclusion}`];
  if (noteList.length)
    parts.push(
      `## Appendix: reviewer notes\n\n${noteList.map((n) => `### ${n.section}. ${n.heading}\n\n${n.notes.map((x) => `- ${x}`).join("\n")}`).join("\n\n")}`,
    );
  await ctx.files.write("report.md", `${parts.join("\n\n")}\n`);
}

// The approval shows the report it asks about; a re-ask shows why.
export function Final(ctx: Ctx) {
  ctx.form("final", {
    message: ctx.variables.finalNote || undefined,
    display: { kind: "file", path: "report.md", label: "The report" },
  });
}
