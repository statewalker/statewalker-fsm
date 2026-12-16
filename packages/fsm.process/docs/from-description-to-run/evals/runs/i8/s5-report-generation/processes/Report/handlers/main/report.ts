// The Report process's handlers: the requester's forms, the fan-out of sections, and the assembly.
type Shared = { content: string; version: string };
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
type Outline = { title: string; sections: Array<{ heading: string; bullets: string[] }> };
// The agent may return the outline as an object or as its JSON text (the trigger accepted either).
const outlineOf = (ctx: Ctx): Outline => {
  const o = ctx.variables.outline;
  return typeof o === "string" ? JSON.parse(o) : o;
};

export function Brief(ctx: Ctx) {
  ctx.form("brief", {
    message: ctx.previousReason ? `What report do you need? ${ctx.previousReason}` : undefined,
    default: ctx.variables.brief,
  });
}

export function ApproveOutline(ctx: Ctx) {
  const o = outlineOf(ctx);
  const text = [
    `# ${o.title}`,
    ...o.sections.map((s, i) => `${i + 1}. ${s.heading}\n${s.bullets.map((b) => `   - ${b}`).join("\n")}`),
  ].join("\n");
  const note = ctx.variables.outlineNote ? `${ctx.variables.outlineNote}\n\n` : "";
  ctx.form("outlineReview", { message: `${note}Approve the outline, or send it back with comments.\n\n${text}` });
}

export async function Sections(ctx: Ctx) {
  const o = outlineOf(ctx);
  const brief = ctx.variables.brief as { subject: string; audience: string };
  const all = o.sections.map((_, i) => i + 1);
  const redo: number[] = ctx.visit > 1 && Array.isArray(ctx.variables.redo) ? ctx.variables.redo : all;
  const keys: string[] = [];
  for (const slot of redo) {
    const s = o.sections[slot - 1];
    const key = `section-${slot}-r${ctx.visit}`;
    const parameters: Record<string, unknown> = {
      slot,
      subject: brief.subject,
      audience: brief.audience,
      heading: s.heading,
      bullets: s.bullets,
    };
    if (ctx.visit > 1) {
      parameters.previous = (await ctx.shared.read(`sections/${slot}.md`))?.content ?? "";
      parameters.changes = ctx.variables.changeRequest ?? "";
    }
    ctx.spawn(key, { process: "Section", parameters });
    keys.push(key);
  }
  ctx.variables.pending = keys;
}

export async function Collect(ctx: Ctx) {
  const o = outlineOf(ctx);
  const parts: string[] = [];
  const notes: Array<{ slot: number; heading: string; notes: string }> = [];
  for (let i = 0; i < o.sections.length; i++) {
    const slot = i + 1;
    parts.push(((await ctx.shared.read(`sections/${slot}.md`))?.content ?? "").trim());
    const meta = await ctx.shared.read(`sections/${slot}.json`);
    const kept = meta ? String(JSON.parse(meta.content).notes ?? "").trim() : "";
    if (kept) notes.push({ slot, heading: o.sections[i].heading, notes: kept });
  }
  await ctx.files.write("sections.md", `${parts.join("\n\n")}\n`);
  ctx.variables.reviewNotes = notes;
  ctx.variables.collected = `sections.md@${ctx.visit}`;
}

export async function Compose(ctx: Ctx) {
  const o = outlineOf(ctx);
  const notes = (ctx.variables.reviewNotes ?? []) as Array<{ slot: number; heading: string; notes: string }>;
  const intro = ((await ctx.files.read("intro.md")) ?? "").trim();
  const conclusion = ((await ctx.files.read("conclusion.md")) ?? "").trim();
  const sections = ((await ctx.files.read("sections.md")) ?? "").trim();
  const parts = [`# ${o.title}`, `## Introduction\n\n${intro}`, sections, `## Conclusion\n\n${conclusion}`];
  if (notes.length)
    parts.push(
      `## Appendix: reviewer notes\n\n${notes
        .map((n) => `### ${n.slot}. ${n.heading}\n\n${n.notes.split("\n").map((l) => `- ${l.replace(/^[-*]\s*/, "")}`).join("\n")}`)
        .join("\n\n")}`,
    );
  await ctx.files.write("report.md", `${parts.join("\n\n")}\n`);
  ctx.variables.composed = `report.md@${ctx.visit}`;
}

export function FinalApproval(ctx: Ctx) {
  const o = outlineOf(ctx);
  const list = o.sections.map((s, i) => `${i + 1}. ${s.heading}`).join("\n");
  const note = ctx.variables.finalNote ? `${ctx.variables.finalNote}\n\n` : "";
  ctx.form("final", {
    message: `${note}Approve the report, or ask for changes to named sections:\n\n${list}`,
    display: { kind: "file", path: "report.md", label: "The report" },
  });
}
