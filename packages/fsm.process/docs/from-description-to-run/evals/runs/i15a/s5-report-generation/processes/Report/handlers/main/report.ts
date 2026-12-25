// Report's handlers: the requester's forms, the Section children per round, joining the sections.
type Shared = { content: string; version: string };
type Plan = { title: string; sections: { question: number; heading: string; bullets: string[] }[] };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  previousReason?: string;
  files: { read(p: string): Promise<string | undefined>; write(p: string, c: string): Promise<void> };
  shared: { read(p: string): Promise<Shared | undefined> };
  form(
    id: string,
    o?: { message?: string; default?: Record<string, unknown>; display?: { kind: "file"; path: string; label?: string } },
  ): unknown;
  spawn(key: string, r: { process: string; parameters?: Record<string, unknown> }): unknown;
};

async function put(ctx: Ctx, path: string, text: string) {
  if ((await ctx.files.read(path)) !== text) await ctx.files.write(path, text);
}

export function Brief(ctx: Ctx) {
  ctx.form("brief", { message: ctx.variables.briefNote || undefined });
}

export async function OutlineReview(ctx: Ctx) {
  const plan = ctx.variables.outlinePlan as Plan;
  const text = [
    `# ${plan.title}`,
    "",
    ...plan.sections.flatMap((s) => [`## ${s.question}. ${s.heading}`, "", ...s.bullets.map((b) => `- ${b}`), ""]),
  ].join("\n");
  await put(ctx, "outline.md", text);
  ctx.form("outlineReview", {
    message: ctx.variables.reviewNote || undefined,
    display: { kind: "file", path: "outline.md", label: "The proposed outline" },
  });
}

export async function Sections(ctx: Ctx) {
  const plan = ctx.variables.outlinePlan as Plan;
  const brief = ctx.variables.brief as { subject: string; audience: string };
  const first = ctx.visit === 1;
  const numbers: number[] = first ? plan.sections.map((s) => s.question) : (ctx.variables.redo ?? []);
  const keys: string[] = [];
  for (const n of numbers) {
    const s = plan.sections[n - 1];
    if (!s) continue;
    const key = `section-${n}-r${ctx.visit}`;
    const previous = first ? undefined : (await ctx.shared.read(`sections/${n}.md`))?.content;
    ctx.spawn(key, {
      process: "Section",
      parameters: {
        number: n,
        heading: s.heading,
        bullets: s.bullets,
        audience: brief.audience,
        subject: brief.subject,
        title: plan.title,
        ...(first ? {} : { change: ctx.variables.changeRequest, ...(previous ? { previous } : {}) }),
      },
    });
    keys.push(key);
  }
  ctx.variables.pending = keys;
}

export async function Gather(ctx: Ctx) {
  const plan = ctx.variables.outlinePlan as Plan;
  const body: string[] = [];
  const notes: string[] = [];
  for (const s of plan.sections) {
    const text = (await ctx.shared.read(`sections/${s.question}.md`))?.content ?? "_This section is missing._";
    body.push(`## ${s.heading}`, "", text.trim(), "");
    const meta = (await ctx.shared.read(`notes/${s.question}.json`))?.content;
    const left = meta ? String(JSON.parse(meta).notes ?? "") : "";
    for (const line of left.split("\n").map((l) => l.replace(/^[-*]\s*/, "").trim()).filter(Boolean))
      notes.push(`- ${s.heading}: ${line}`);
  }
  await put(ctx, "body.md", body.join("\n"));
  await put(ctx, "notes.md", notes.length ? `${notes.join("\n")}\n` : "No remaining reviewer notes.\n");
  ctx.variables.gathered = { sections: plan.sections.length, notes: notes.length, visit: ctx.visit };
}

export async function Assemble(ctx: Ctx) {
  const plan = ctx.variables.outlinePlan as Plan;
  const read = async (p: string) => ((await ctx.files.read(p)) ?? "").trim();
  const report = [
    `# ${plan.title}`,
    "",
    "## Introduction",
    "",
    await read("intro.md"),
    "",
    await read("body.md"),
    "",
    "## Conclusion",
    "",
    await read("conclusion.md"),
    "",
    "## Appendix: remaining reviewer notes",
    "",
    await read("notes.md"),
    "",
  ].join("\n");
  await put(ctx, "report.md", report);
  ctx.variables.assembled = `report.md@${ctx.visit}`;
}

export function FinalApproval(ctx: Ctx) {
  ctx.form("finalReview", {
    message: ctx.variables.finalNote || undefined,
    display: { kind: "file", path: "report.md", label: "The report" },
  });
}
