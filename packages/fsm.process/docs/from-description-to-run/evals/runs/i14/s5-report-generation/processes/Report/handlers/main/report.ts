// Report's handlers: the requester's forms, the fan-out of sections, the assembly of the report.
type Shared = { content: string; version: string };
type Plan = { title: string; sections: { heading: string; bullets: string[] }[] };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  previousReason?: string;
  files: { read(p: string): Promise<string | undefined>; write(p: string, c: string): Promise<void>; exists(p: string): Promise<boolean> };
  shared: { read(p: string): Promise<Shared | undefined>; write(p: string, c: string, o?: { version?: string }): Promise<string> };
  form(id: string, overrides?: { message?: string; default?: Record<string, unknown>; display?: { kind: "file"; path: string; label?: string } }): unknown;
  spawn(key: string, r: { process: string; parameters?: Record<string, unknown> }): unknown;
};

/** Removes a leading Markdown heading line an agent may have added. */
const body = (text: string) => text.replace(/^\s*#{1,6}\s+[^\n]*\n+/, "").trim();

export function Brief(ctx: Ctx) {
  const note = ctx.variables.briefNote;
  ctx.form("brief", { message: note ? `${note} What should the report be about, for whom, and which questions must it answer (up to eight, one per line)?` : undefined });
}

export function ApproveOutline(ctx: Ctx) {
  const note = ctx.variables.outlineNote;
  ctx.form("outlineReview", {
    message: note ? `${note} Approve this outline, or send it back with comments?` : undefined,
    display: { kind: "file", path: "outline.md", label: "The proposed outline" },
  });
}

export async function Sections(ctx: Ctx) {
  const plan = ctx.variables.plan as Plan;
  const brief = ctx.variables.brief as { subject: string; audience: string };
  const redo = ctx.visit > 1 ? ((ctx.variables.redo as number[] | undefined) ?? []) : [];
  const slots = redo.length ? redo : plan.sections.map((_, i) => i + 1);
  const keys: string[] = [];
  for (const slot of slots) {
    const s = plan.sections[slot - 1];
    const key = `section-${slot}-r${ctx.visit}`;
    const previous = redo.length ? ((await ctx.shared.read(`sections/${slot}.md`))?.content ?? "") : "";
    ctx.spawn(key, {
      process: "Section",
      parameters: {
        slot, title: plan.title, subject: brief.subject, audience: brief.audience,
        heading: s.heading, bullets: s.bullets,
        changes: redo.length ? String(ctx.variables.changeNotes ?? "") : "", previous,
      },
    });
    keys.push(key);
  }
  ctx.variables.pending = keys;
}

export async function Collect(ctx: Ctx) {
  const plan = ctx.variables.plan as Plan;
  const parts: string[] = [];
  const notes: { slot: number; heading: string; notes: string }[] = [];
  for (let i = 0; i < plan.sections.length; i++) {
    const slot = i + 1;
    const text = (await ctx.shared.read(`sections/${slot}.md`))?.content ?? "";
    parts.push(`## ${slot}. ${plan.sections[i].heading}\n\n${body(text)}\n`);
    const meta = (await ctx.shared.read(`sections/${slot}.json`))?.content;
    const kept = meta ? String(JSON.parse(meta).notes ?? "").trim() : "";
    if (kept) notes.push({ slot, heading: plan.sections[i].heading, notes: kept });
  }
  await ctx.files.write("body.md", parts.join("\n"));
  ctx.variables.reviewNotes = notes;
}

export async function Assemble(ctx: Ctx) {
  const plan = ctx.variables.plan as Plan;
  const notes = (ctx.variables.reviewNotes ?? []) as { slot: number; heading: string; notes: string }[];
  const intro = body((await ctx.files.read("intro.md")) ?? "");
  const conclusion = body((await ctx.files.read("conclusion.md")) ?? "");
  const sections = ((await ctx.files.read("body.md")) ?? "").trim();
  const out = [`# ${plan.title}`, "", "## Introduction", "", intro, "", sections, "", "## Conclusion", "", conclusion, ""];
  if (notes.length) {
    out.push("## Appendix: remaining reviewer notes", "");
    for (const n of notes) {
      out.push(`### ${n.slot}. ${n.heading}`, "");
      for (const l of n.notes.split(/\r?\n/).map((x) => x.trim()).filter(Boolean)) out.push(l.startsWith("- ") ? l : `- ${l}`);
      out.push("");
    }
  }
  await ctx.files.write("report.md", out.join("\n"));
}

export function FinalApproval(ctx: Ctx) {
  const note = ctx.variables.finalNote;
  ctx.form("final", {
    message: note ? `${note} Approve the report, or ask for changes to named sections?` : undefined,
    display: { kind: "file", path: "report.md", label: "The report" },
  });
}
