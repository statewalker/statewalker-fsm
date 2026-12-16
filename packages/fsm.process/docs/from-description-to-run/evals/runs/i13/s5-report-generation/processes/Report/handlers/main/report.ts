// Report's handlers. The forms show what the requester decides on (the outline, the report);
// Write starts one Section child per section of this round under a fixed key; Collect reads the
// shared sections in outline order; Assemble writes report.md. Outline and Frame are agent states.
type Shared = { content: string; version: string };
type Plan = { title: string; sections: { heading: string; bullets: string[] }[] };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  previousReason?: string;
  files: {
    read(p: string): Promise<string | undefined>;
    write(p: string, c: string): Promise<void>;
  };
  shared: { read(p: string): Promise<Shared | undefined> };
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

async function writeIfChanged(ctx: Ctx, path: string, text: string) {
  if ((await ctx.files.read(path)) !== text) await ctx.files.write(path, text);
}

export function Brief(ctx: Ctx) {
  const note = ctx.variables.briefNote;
  ctx.form("brief", note ? { message: note } : undefined);
}

export async function ApproveOutline(ctx: Ctx) {
  const plan = ctx.variables.plan as Plan;
  const lines = [`# ${plan.title}`, ""];
  plan.sections.forEach((s, i) => {
    lines.push(`## ${i + 1}. ${s.heading}`, "", ...s.bullets.map((b) => `- ${b}`), "");
  });
  await writeIfChanged(ctx, "outline.md", lines.join("\n"));
  const note = ctx.variables.outlineNote;
  ctx.form("outlineReview", {
    ...(note ? { message: note } : {}),
    display: { kind: "file", path: "outline.md", label: "The proposed outline" },
  });
}

export async function Write(ctx: Ctx) {
  const plan = ctx.variables.plan as Plan;
  const brief = ctx.variables.brief as { subject: string; audience: string; questions: string[] };
  const round = ctx.visit;
  const slots = (ctx.variables.toWrite as number[] | undefined) ?? plan.sections.map((_, i) => i + 1);
  const changes = round > 1 ? (ctx.variables.changeRequest as string | undefined) : undefined;
  {
    const keys: string[] = [];
    for (const slot of slots) {
      const s = plan.sections[slot - 1];
      if (!s) continue;
      const key = `section-${slot}-r${round}`;
      const previous = changes ? (await ctx.shared.read(`sections/${slot}.md`))?.content : undefined;
      ctx.spawn(key, {
        process: "Section",
        parameters: {
          slot,
          heading: s.heading,
          bullets: s.bullets.map((b) => `- ${b}`).join("\n"),
          question: brief.questions[slot - 1] ?? "",
          title: plan.title,
          subject: brief.subject,
          audience: brief.audience,
          ...(changes ? { changes } : {}),
          ...(previous ? { previous } : {}),
        },
      });
      keys.push(key);
    }
    ctx.variables.pending = keys;
  }
}

export async function Collect(ctx: Ctx) {
  const plan = ctx.variables.plan as Plan;
  const parts: string[] = [];
  const notes: { slot: number; heading: string; notes: string }[] = [];
  for (let i = 0; i < plan.sections.length; i++) {
    const slot = i + 1;
    const text = (await ctx.shared.read(`sections/${slot}.md`))?.content ?? "";
    const metaText = (await ctx.shared.read(`sections/${slot}.json`))?.content;
    const meta = metaText ? (JSON.parse(metaText) as { notes?: string }) : {};
    parts.push(`## ${plan.sections[i].heading}`, "", text.trim(), "");
    if (meta.notes?.trim()) notes.push({ slot, heading: plan.sections[i].heading, notes: meta.notes.trim() });
  }
  await writeIfChanged(ctx, "body.md", parts.join("\n"));
  ctx.variables.reviewNotes = notes;
}

export async function Assemble(ctx: Ctx) {
  const plan = ctx.variables.plan as Plan;
  const notes = (ctx.variables.reviewNotes as { slot: number; heading: string; notes: string }[]) ?? [];
  const body = (await ctx.files.read("body.md")) ?? "";
  const intro = ((await ctx.files.read("intro.md")) ?? "").trim();
  const conclusion = ((await ctx.files.read("conclusion.md")) ?? "").trim();
  const out = [`# ${plan.title}`, "", "## Introduction", "", intro, "", body.trim(), "", "## Conclusion", "", conclusion, ""];
  if (notes.length) {
    out.push("## Appendix: reviewer notes", "");
    for (const n of notes) {
      out.push(`### ${n.slot}. ${n.heading}`, "");
      for (const line of n.notes.split("\n").map((l) => l.replace(/^\s*[-*]\s*/, "").trim()).filter(Boolean))
        out.push(`- ${line}`);
      out.push("");
    }
  }
  await writeIfChanged(ctx, "report.md", out.join("\n"));
  ctx.variables.assembled = `round ${ctx.variables.round ?? 1}, visit ${ctx.visit}`;
}

export function FinalApproval(ctx: Ctx) {
  const note = ctx.variables.finalNote;
  ctx.form("finalReview", {
    ...(note ? { message: note } : {}),
    display: { kind: "file", path: "report.md", label: "The report" },
  });
}
