// Report's handlers: people's steps open their forms; code states join the sections. Set values, never increment.
type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  previousReason?: string;
  files: { read(p: string): Promise<string | undefined>; write(p: string, c: string): Promise<void> };
  shared: { read(p: string): Promise<Shared | undefined> };
  form(id: string, o?: { message?: string; default?: unknown; display?: { kind: "file"; path: string; label?: string } }): unknown;
  spawn(key: string, r: { process: string; parameters?: Record<string, unknown> }): unknown;
};
type Plan = { title: string; sections: { heading: string; bullets: string[] }[] };

export function Brief(ctx: Ctx) {
  ctx.form("brief", { message: ctx.variables.note || undefined });
}
// A form judging earlier work shows it.
export function OutlineReview(ctx: Ctx) {
  ctx.form("outline", { display: { kind: "file", path: "outline.md", label: "Proposed outline" } });
}
// One child per section, under a fixed key per section and round; a later round starts only the sections named,
// passing the previous text and the requester's comments (a new instance gets no reason).
export async function Sections(ctx: Ctx) {
  const plan: Plan = ctx.variables.plan;
  const brief = ctx.variables.brief ?? {};
  const all = plan.sections.map((_, i) => i + 1);
  const round: number[] = ctx.visit > 1 ? (ctx.variables.redo ?? []) : all;
  const keys: string[] = [];
  for (const n of round) {
    const s = plan.sections[n - 1];
    const previous = ctx.visit > 1 ? ((await ctx.shared.read(`sections/${n}.md`))?.content ?? "") : "";
    const key = `section-${n}-r${ctx.visit}`;
    ctx.spawn(key, {
      process: "Section",
      parameters: {
        index: n, heading: s.heading, bullets: s.bullets.join("\n"), subject: brief.subject, audience: brief.audience,
        previous, changes: ctx.visit > 1 ? (ctx.variables.requested ?? "") : "",
      },
    });
    keys.push(key);
  }
  ctx.variables.pending = keys;
}
// The sections in outline order under their headings; the remaining notes per section for the appendix.
export async function Collect(ctx: Ctx) {
  const plan: Plan = ctx.variables.plan;
  const parts: string[] = [];
  const notes: string[] = [];
  for (const [i, s] of plan.sections.entries()) {
    const text = (await ctx.shared.read(`sections/${i + 1}.md`))?.content ?? "";
    parts.push(`## ${s.heading}\n\n${text.trim()}`);
    const n = ((await ctx.shared.read(`sections/${i + 1}.notes.md`))?.content ?? "").trim();
    if (n) notes.push(`### ${s.heading}\n\n${n.split("\n").map((l) => l.trim()).filter(Boolean).map((l) => (l.startsWith("- ") ? l : `- ${l}`)).join("\n")}`);
  }
  await ctx.files.write("body.md", `${parts.join("\n\n")}\n`);
  await ctx.files.write("notes.md", `${notes.length ? notes.join("\n\n") : "No remaining reviewer notes."}\n`);
  ctx.variables.collected = `round-${ctx.visit}`;
}
export async function Assemble(ctx: Ctx) {
  const plan: Plan = ctx.variables.plan;
  const read = async (p: string) => ((await ctx.files.read(p)) ?? "").trim();
  const text = [
    `# ${plan.title}`,
    `## Introduction\n\n${await read("intro.md")}`,
    await read("body.md"),
    `## Conclusion\n\n${await read("conclusion.md")}`,
    `## Appendix: reviewer notes\n\n${await read("notes.md")}`,
  ].join("\n\n");
  await ctx.files.write("report.md", `${text}\n`);
  ctx.variables.assembled = `round-${ctx.visit}`;
}
export function FinalReview(ctx: Ctx) {
  const plan: Plan = ctx.variables.plan;
  const list = plan.sections.map((s, i) => `${i + 1}. ${s.heading}`).join("; ");
  const note = ctx.variables.note ? `${ctx.variables.note} ` : "";
  ctx.form("final", {
    message: `${note}Approve the report, or ask for changes: name the sections (${list}) and say what to change.`,
    display: { kind: "file", path: "report.md", label: "The report" },
  });
}
