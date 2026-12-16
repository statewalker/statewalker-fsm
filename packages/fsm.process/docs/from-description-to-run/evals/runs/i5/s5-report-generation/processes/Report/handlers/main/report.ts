// Report's handlers: the requester's forms, the fan-out of Section children, and the assembly.
type Shared = { content: string; version: string };
type Outline = { title: string; sections: { heading: string; bullets: string[] | string }[] };
type BriefT = { subject: string; audience: string; questions: string[] };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  previousReason?: string;
  files: {
    read(p: string): Promise<string | undefined>;
    write(p: string, c: string): Promise<void>;
  };
  shared: {
    read(p: string): Promise<Shared | undefined>;
    write(p: string, c: string, o?: { version?: string }): Promise<string>;
  };
  form(
    id: string,
    o?: {
      message?: string;
      default?: Record<string, unknown>;
      display?: { kind: "file"; path: string; label?: string };
    },
  ): unknown;
  spawn(key: string, r: { process: string; parameters?: Record<string, unknown> }): unknown;
};

const parse = <T>(v: unknown): T | undefined => {
  if (typeof v !== "string") return v as T | undefined;
  try {
    return JSON.parse(v) as T;
  } catch {
    return undefined;
  }
};
const bulletsOf = (b: string[] | string) => (Array.isArray(b) ? b : String(b).split("\n")).filter(Boolean);

export function Brief(ctx: Ctx) {
  ctx.form("brief", ctx.previousReason ? { message: ctx.previousReason } : undefined);
}

export function OutlineReview(ctx: Ctx) {
  ctx.form("outline", { display: { kind: "file", path: "outline.md", label: "The proposed outline" } });
}

export async function WriteSections(ctx: Ctx) {
  const outline = parse<Outline>(ctx.variables.outline);
  const brief = ctx.variables.brief as BriefT;
  if (!outline?.sections?.length) return;
  const all = outline.sections.map((_, i) => i + 1);
  const redo = (ctx.variables.redo as number[] | undefined) ?? [];
  const slots = ctx.visit > 1 && redo.length ? redo : all;
  const keys: string[] = [];
  for (const slot of slots) {
    const s = outline.sections[slot - 1];
    const parameters: Record<string, unknown> = {
      slot,
      title: outline.title,
      heading: s.heading,
      bullets: bulletsOf(s.bullets).join("\n"),
      question: brief?.questions?.[slot - 1] ?? s.heading,
      audience: brief?.audience ?? "",
    };
    if (ctx.visit > 1) {
      if (ctx.variables.changes) parameters.request = ctx.variables.changes;
      const previous = (await ctx.shared.read(`sections/${slot}.md`))?.content;
      if (previous) parameters.previous = previous;
    }
    const key = `section-${slot}-r${ctx.visit}`;
    ctx.spawn(key, { process: "Section", parameters });
    keys.push(key);
  }
  ctx.variables.pending = keys;
  ctx.variables.sectionsRound = ctx.visit;
}

export async function Collect(ctx: Ctx) {
  const outline = parse<Outline>(ctx.variables.outline);
  if (!outline) return;
  const body: string[] = [];
  const notes: string[] = [];
  for (let i = 1; i <= outline.sections.length; i++) {
    const heading = outline.sections[i - 1].heading;
    const text = (await ctx.shared.read(`sections/${i}.md`))?.content ?? "";
    body.push(`## ${i}. ${heading}\n\n${text.trim()}\n`);
    const n = ((await ctx.shared.read(`notes/${i}.md`))?.content ?? "").trim();
    if (n) notes.push(`### ${i}. ${heading}\n\n${n}\n`);
  }
  await ctx.files.write("body.md", body.join("\n"));
  await ctx.files.write("appendix.md", notes.length ? notes.join("\n") : "No remaining reviewer notes.\n");
  ctx.variables.reportRound = ctx.variables.sectionsRound;
}

export async function Compose(ctx: Ctx) {
  const outline = parse<Outline>(ctx.variables.outline);
  const read = async (p: string) => ((await ctx.files.read(p)) ?? "").trim();
  const report = [
    `# ${outline?.title ?? "Report"}`,
    `## Introduction\n\n${await read("introduction.md")}`,
    await read("body.md"),
    `## Conclusion\n\n${await read("conclusion.md")}`,
    `## Appendix: reviewer notes\n\n${await read("appendix.md")}`,
  ].join("\n\n");
  await ctx.files.write("report.md", `${report}\n`);
  ctx.variables.composedRound = ctx.variables.reportRound;
}

export function FinalReview(ctx: Ctx) {
  ctx.form("final", {
    message: ctx.previousReason
      ? `Approve the report, or name the sections to change? (${ctx.previousReason})`
      : "Approve the report, or name the sections to change?",
    display: { kind: "file", path: "report.md", label: "The report" },
  });
}
