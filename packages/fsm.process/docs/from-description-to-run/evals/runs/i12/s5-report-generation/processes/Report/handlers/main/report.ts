// Report's handlers: the requester's forms, the fan-out of sections, and the code that joins the
// shared sections into the report.
type Shared = { content: string; version: string };
type Plan = { title: string; sections: { question: string; heading: string; bullets: string[] }[] };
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

async function put(ctx: Ctx, path: string, text: string) {
  if ((await ctx.files.read(path)) !== text) await ctx.files.write(path, text);
}

export function Brief(ctx: Ctx) {
  const note = ctx.variables.briefNote;
  ctx.form("brief", { message: note ? `${note} What should the report be about?` : undefined });
}

export async function ApproveOutline(ctx: Ctx) {
  const plan = ctx.variables.plan as Plan;
  const text = [
    `# ${plan.title}`,
    "",
    ...plan.sections.flatMap((s, i) => [`## ${i + 1}. ${s.heading}`, `_Answers: ${s.question}_`, "", ...s.bullets.map((b) => `- ${b}`), ""]),
  ].join("\n");
  await put(ctx, "outline.md", text);
  const note = ctx.variables.outlineNote;
  ctx.form("outlineReview", {
    message: note ? `${note} Approve this outline, or send it back with comments.` : undefined,
    display: { kind: "file", path: "outline.md", label: "The proposed outline" },
  });
}

export async function Sections(ctx: Ctx) {
  const plan = ctx.variables.plan as Plan;
  const brief = ctx.variables.brief as { subject: string; audience: string };
  const round = ctx.visit;
  const redo: number[] = round === 1 ? plan.sections.map((_, i) => i + 1) : (ctx.variables.redo ?? []);
  const keys: string[] = [];
  for (const n of redo) {
    const s = plan.sections[n - 1];
    const key = `section-${n}-r${round}`;
    const extra: Record<string, unknown> = {};
    if (round > 1) {
      extra.changes = ctx.variables.requested;
      const previous = (await ctx.shared.read(`sections/${n}.md`))?.content;
      if (previous) extra.previous = previous;
    }
    ctx.spawn(key, {
      process: "Section",
      parameters: { index: n, heading: s.heading, bullets: s.bullets, subject: brief.subject, audience: brief.audience, title: plan.title, ...extra },
    });
    keys.push(key);
  }
  ctx.variables.pending = keys;
}

export async function Collect(ctx: Ctx) {
  const plan = ctx.variables.plan as Plan;
  const parts: string[] = [];
  const reviewNotes: { index: number; heading: string; notes: string }[] = [];
  for (const [i, s] of plan.sections.entries()) {
    const n = i + 1;
    const text = (await ctx.shared.read(`sections/${n}.md`))?.content ?? "";
    parts.push(`## ${n}. ${s.heading}\n\n${text.trim()}\n`);
    const meta = (await ctx.shared.read(`sections/${n}.json`))?.content;
    const notes = meta ? String(JSON.parse(meta).notes ?? "").trim() : "";
    if (notes) reviewNotes.push({ index: n, heading: s.heading, notes });
  }
  await put(ctx, "body.md", parts.join("\n"));
  ctx.variables.reviewNotes = reviewNotes;
}

export async function Assemble(ctx: Ctx) {
  const plan = ctx.variables.plan as Plan;
  const notes = (ctx.variables.reviewNotes ?? []) as { index: number; heading: string; notes: string }[];
  const body = (await ctx.files.read("body.md")) ?? "";
  const intro = ((await ctx.files.read("intro.md")) ?? "").trim();
  const conclusion = ((await ctx.files.read("conclusion.md")) ?? "").trim();
  const out = [`# ${plan.title}`, "", "## Introduction", "", intro, "", body.trim(), "", "## Conclusion", "", conclusion, ""];
  if (notes.length) {
    out.push("## Appendix: remaining reviewer notes", "");
    for (const n of notes) out.push(`### ${n.index}. ${n.heading}`, "", n.notes, "");
  }
  await put(ctx, "report.md", out.join("\n"));
  ctx.variables.assembled = ctx.visit;
}

export function FinalApproval(ctx: Ctx) {
  const note = ctx.variables.finalNote;
  ctx.form("final", {
    message: note ? `${note} Approve the report, or ask for changes to named sections.` : undefined,
    display: { kind: "file", path: "report.md", label: "The report" },
  });
}
