// The Report process's handlers: people's forms, the fan-out of Section children, and the code
// that gathers the published sections and composes report.md.
type Shared = { content: string; version: string };
type Outline = { title: string; sections: { heading: string; bullets: string[] }[] };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  files: { read(p: string): Promise<string | undefined>; write(p: string, c: string): Promise<void> };
  shared: { read(p: string): Promise<Shared | undefined> };
  form(id: string, overrides?: { message?: string; display?: { kind: "file"; path: string; label?: string } }): unknown;
  spawn(key: string, r: { process: string; parameters?: Record<string, unknown> }): unknown;
};

const ACCEPT = "accept";

export function Brief(ctx: Ctx) {
  ctx.form("brief");
}

export function ReviewOutline(ctx: Ctx) {
  const outline = ctx.variables.outline as Outline | undefined;
  ctx.form("outlineDecision", {
    message: `Approve the outline of "${outline?.title ?? "the report"}"?`,
    display: { kind: "file", path: "outline.md", label: "The outline" },
  });
}

// One Section child per section to write this round, under a fixed key per section and round.
export async function Sections(ctx: Ctx) {
  const outline = ctx.variables.outline as Outline;
  const brief = ctx.variables.brief as { subject: string; audience: string };
  const round = (ctx.variables.round as number | undefined) ?? 1;
  const toWrite = (ctx.variables.toWrite as number[] | undefined) ?? [];
  const changes = (ctx.variables.changes as Record<string, string> | undefined) ?? {};
  const modes = String(ctx.variables.reviewModes ?? "").split(",");
  const keys: string[] = [];
  for (const slot of toWrite) {
    const section = outline.sections[slot - 1];
    if (!section) continue;
    const previous = round > 1 ? ((await ctx.shared.read(`sections/${slot}.md`))?.content ?? "") : "";
    const key = `section-${slot}-r${round}`;
    ctx.spawn(key, {
      process: "Section",
      parameters: {
        slot,
        heading: section.heading,
        bullets: section.bullets.join("\n"),
        subject: brief.subject,
        audience: brief.audience,
        change: round > 1 ? (changes[String(slot)] ?? "") : "",
        previous,
        reviewMode: modes[slot - 1]?.trim() || ACCEPT,
      },
    });
    keys.push(key);
  }
  ctx.variables.pending = keys;
}

export async function Collect(ctx: Ctx) {
  const outline = ctx.variables.outline as Outline;
  const body: string[] = [];
  const notes: string[] = [];
  for (let slot = 1; slot <= outline.sections.length; slot++) {
    const text = (await ctx.shared.read(`sections/${slot}.md`))?.content ?? "";
    body.push(text.trim());
    const note = ((await ctx.shared.read(`notes/${slot}.md`))?.content ?? "").trim();
    if (note) notes.push(`### ${slot}. ${outline.sections[slot - 1].heading}\n\n${note}`);
  }
  await ctx.files.write("body.md", `${body.join("\n\n")}\n`);
  await ctx.files.write("appendix.md", notes.length ? `${notes.join("\n\n")}\n` : "No remaining reviewer notes.\n");
  ctx.variables.collectedRound = ctx.variables.round;
}

export async function Compose(ctx: Ctx) {
  const outline = ctx.variables.outline as Outline;
  const part = async (p: string) => ((await ctx.files.read(p)) ?? "").trim();
  const report = [
    `# ${outline.title}`,
    `## Introduction\n\n${await part("intro.md")}`,
    await part("body.md"),
    `## Conclusion\n\n${await part("conclusion.md")}`,
    `## Appendix: remaining reviewer notes\n\n${await part("appendix.md")}`,
  ].join("\n\n");
  await ctx.files.write("report.md", `${report}\n`);
  ctx.variables.composedRound = ctx.variables.round;
}

export function FinalApproval(ctx: Ctx) {
  ctx.form("finalDecision", {
    message: `Approve the report (round ${ctx.variables.round})?`,
    display: { kind: "file", path: "report.md", label: "The report" },
  });
}
