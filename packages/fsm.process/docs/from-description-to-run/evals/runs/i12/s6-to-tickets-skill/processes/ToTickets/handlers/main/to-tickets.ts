type Ticket = { n: number; title: string; slug?: string; kind: string; blockedBy: number[]; delivers: string; criteria: string[] };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  files: { read(p: string): Promise<string | undefined>; write(p: string, c: string): Promise<void>; exists(p: string): Promise<boolean> };
  form(id: string, overrides?: { message?: string; default?: Record<string, unknown>; display?: { kind: "file"; path: string; label?: string } }): unknown;
};

export function Quiz(ctx: Ctx) {
  ctx.form("breakdown", {
    message: ctx.variables.quizNote || undefined,
    display: { kind: "file", path: "breakdown.md", label: "Proposed breakdown" },
  });
}

export function AskTracker(ctx: Ctx) {
  ctx.form("tracker");
}

export async function WriteLocal(ctx: Ctx) {
  const tickets: Ticket[] = ctx.variables.ticketList ?? [];
  const feature = String(ctx.variables.featureSlug ?? "feature");
  const label = String(ctx.variables.readyLabel ?? "ready-for-agent");
  const pad = (n: number) => String(n).padStart(2, "0");
  const slugOf = (t: Ticket) =>
    String(t.slug || t.title).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || `ticket-${t.n}`;
  const written: string[] = [];
  for (const t of tickets) {
    const blockers = t.blockedBy.length
      ? t.blockedBy.map((b) => `${pad(b)}: ${tickets[b - 1]?.title ?? ""}`).join(", ")
      : "None (can start immediately)";
    const text = [
      `# ${pad(t.n)}: ${t.title}`,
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
    const path = `.scratch/${feature}/issues/${pad(t.n)}-${slugOf(t)}.md`;
    await ctx.files.write(path, text);
    written.push(path);
  }
  ctx.variables.written = written;
}
