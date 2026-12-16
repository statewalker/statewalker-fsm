// Report's handlers: the requester's forms, the Section children of each round, and the code
// states that collect the sections and compose report.md.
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
type Plan = { title: string; sections: { heading: string; bullets: string[] }[] };
type Collected = { slot: number; heading: string; text: string; notes: string };

export function Brief(ctx: Ctx) {
  const note = ctx.variables.briefNote;
  ctx.form("brief", {
    message: note ? `What should the report be about? ${note}` : "What should the report be about?",
    default: ctx.variables.brief,
  });
}

export function ApproveOutline(ctx: Ctx) {
  const note = ctx.variables.outlineNote;
  ctx.form("outline", {
    message: note ? `Approve the outline, or send it back with comments. ${note}` : "Approve the outline, or send it back with comments.",
    display: { kind: "file", path: "outline.md", label: "The proposed outline" },
  });
}

export async function Sections(ctx: Ctx) {
  const plan = ctx.variables.outlinePlan as Plan | undefined;
  if (!plan) return;
  const brief = ctx.variables.brief ?? {};
  const questions: string[] = ctx.variables.questionList ?? [];
  const all = plan.sections.map((_, i) => i + 1);
  const later = ctx.visit > 1 && Array.isArray(ctx.variables.redo) && ctx.variables.redo.length > 0;
  const slots: number[] = later ? ctx.variables.redo : all;
  const keys: string[] = [];
  for (const slot of slots) {
    const s = plan.sections[slot - 1];
    const key = `section-${slot}-r${ctx.visit}`;
    const previous = later ? ((await ctx.shared.read(`sections/${slot}.md`))?.content ?? "") : "";
    ctx.spawn(key, {
      process: "Section",
      parameters: {
        slot,
        heading: s.heading,
        bullets: s.bullets,
        question: questions[slot - 1] ?? "",
        audience: String(brief.audience ?? ""),
        subject: String(brief.subject ?? ""),
        title: plan.title,
        changes: later ? String(ctx.variables.changeRequest ?? "") : "",
        previous,
      },
    });
    keys.push(key);
  }
  ctx.variables.pending = keys;
}

export async function Collect(ctx: Ctx) {
  const plan = ctx.variables.outlinePlan as Plan | undefined;
  if (!plan) return;
  const out: Collected[] = [];
  for (let i = 0; i < plan.sections.length; i++) {
    const slot = i + 1;
    const text = (await ctx.shared.read(`sections/${slot}.md`))?.content ?? "";
    const meta = (await ctx.shared.read(`sections/${slot}.json`))?.content;
    let notes = "";
    try {
      notes = String(JSON.parse(meta ?? "{}").notes ?? "");
    } catch {
      notes = "";
    }
    out.push({ slot, heading: plan.sections[i].heading, text: text.trim(), notes: notes.trim() });
  }
  ctx.variables.sectionTexts = out;
}

export async function Compose(ctx: Ctx) {
  const plan = ctx.variables.outlinePlan as Plan;
  const sections = (ctx.variables.sectionTexts ?? []) as Collected[];
  const intro = ((await ctx.files.read("introduction.md")) ?? "").trim();
  const outro = ((await ctx.files.read("conclusion.md")) ?? "").trim();
  const parts = [`# ${plan.title}`, "", "## Introduction", "", intro, ""];
  for (const s of sections) parts.push(`## ${s.slot}. ${s.heading}`, "", s.text, "");
  parts.push("## Conclusion", "", outro, "", "## Appendix: remaining reviewer notes", "");
  const noted = sections.filter((s) => s.notes);
  if (!noted.length) parts.push("None: every section was accepted by its reviewer.", "");
  for (const s of noted) {
    parts.push(`### ${s.slot}. ${s.heading}`, "");
    for (const line of s.notes.split(/\r?\n/).filter((l) => l.trim()))
      parts.push(`- ${line.replace(/^\s*[-*]\s*/, "")}`);
    parts.push("");
  }
  await ctx.files.write("report.md", parts.join("\n"));
}

export function FinalApproval(ctx: Ctx) {
  const note = ctx.variables.finalNote;
  ctx.form("final", {
    message: note ? `Approve the report, or ask for changes to named sections. ${note}` : "Approve the report, or ask for changes to named sections.",
    display: { kind: "file", path: "report.md", label: "The report" },
  });
}
