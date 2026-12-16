// Handlers of ToTickets: the user's forms and the local publish.
type Ticket = { number: number; title: string; kind: string; blockedBy: number[]; delivers: string; criteria: string[] };
type Ctx = {
  variables: Record<string, any>;
  files: { write(p: string, c: string): Promise<void> };
  form(id: string, overrides?: { message?: string; display?: { kind: "file"; path: string; label?: string } }): unknown;
};

export function AskTracker(ctx: Ctx) {
  ctx.form("tracker");
}

export function AskPlan(ctx: Ctx) {
  ctx.form("plan");
}

export function Quiz(ctx: Ctx) {
  const ask =
    "Does the granularity feel right (too coarse / too fine)? Are the blocking edges correct: does each ticket only depend on tickets that genuinely gate it? Should any tickets be merged or split further?";
  ctx.form("review", {
    message: ctx.variables.note ? `${ctx.variables.note}\n\n${ask}` : ask,
    display: { kind: "file", path: "breakdown.md", label: "Proposed tickets" },
  });
}

export async function WriteFiles(ctx: Ctx) {
  const raw = ctx.variables.tickets;
  const tickets: Ticket[] = typeof raw === "string" ? JSON.parse(raw) : raw;
  const label = ctx.variables.readyLabel || "ready-for-agent";
  const nn = (n: number) => String(n).padStart(2, "0");
  const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const byNumber = new Map(tickets.map((t) => [Number(t.number), t]));
  const written: string[] = [];
  for (const t of tickets) {
    const blockers = (t.blockedBy ?? []).map((b) => `${nn(Number(b))}: ${byNumber.get(Number(b))?.title}`);
    const text = [
      `# ${nn(t.number)}: ${t.title}`,
      "",
      `**What to build:** ${t.delivers}`,
      "",
      `**Blocked by:** ${blockers.length ? blockers.join(", ") : "None (can start immediately)"}`,
      "",
      `**Status:** ${label}`,
      "",
      ...t.criteria.map((c) => `- [ ] ${c}`),
      "",
    ].join("\n");
    const path = `.scratch/${ctx.variables.featureSlug}/issues/${nn(t.number)}-${slug(t.title)}.md`;
    await ctx.files.write(path, text);
    written.push(path);
  }
  ctx.variables.written = written;
}
