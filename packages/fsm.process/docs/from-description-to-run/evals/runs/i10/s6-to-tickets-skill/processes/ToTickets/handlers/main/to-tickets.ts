type Ticket = { number: number; title: string; slug: string; blockedBy: number[]; delivers: string; criteria: string[] };
type Ctx = {
  variables: Record<string, any>;
  files: { write(p: string, c: string): Promise<void> };
  form(id: string, o?: { message?: string; default?: Record<string, unknown>; display?: { kind: "file"; path: string; label?: string } }): unknown;
};

const QUIZ =
  "Does the granularity feel right (too coarse / too fine)? Are the blocking edges correct: does each ticket only depend on tickets that genuinely gate it? Should any tickets be merged or split further?";

export function AskTracker(ctx: Ctx) {
  ctx.form("tracker");
}

export function Quiz(ctx: Ctx) {
  const note = ctx.variables.note as string | undefined;
  ctx.form("breakdown", {
    message: note ? `${note}\n\n${QUIZ}` : QUIZ,
    display: { kind: "file", path: "breakdown.md", label: "Proposed breakdown" },
  });
}

export async function WriteFiles(ctx: Ctx) {
  const tickets: Ticket[] = ctx.variables.ticketList ?? [];
  const slug = String(ctx.variables.featureSlug);
  const label = String(ctx.variables.readyLabel ?? "ready-for-agent");
  const nn = (n: number) => String(n).padStart(2, "0");
  const written: string[] = [];
  for (const t of tickets) {
    const blockers = t.blockedBy.length
      ? t.blockedBy.map((b) => `${nn(b)}: ${tickets.find((x) => Number(x.number) === Number(b))?.title ?? ""}`).join(", ")
      : "None (can start immediately)";
    const text = [
      `# ${nn(t.number)}: ${t.title}`,
      "",
      `**What to build:** ${t.delivers}`,
      "",
      `**Blocked by:** ${blockers}`,
      "",
      `**Status:** ${label}`,
      "",
      ...t.criteria.map((c) => `- [ ] ${c}`),
      "",
    ].join("\n");
    const path = `.scratch/${slug}/issues/${nn(t.number)}-${t.slug}.md`;
    await ctx.files.write(path, text);
    written.push(path);
  }
  ctx.variables.written = written;
}
