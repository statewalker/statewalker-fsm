// ToTickets' handlers: the quiz opens its form; the local publisher writes one file per ticket at its computed path.
type Ticket = { n: number; title: string; slug: string; blockedBy: number[]; delivers: string; criteria: string[]; snippet?: string };
type Ctx = {
  variables: Record<string, any>;
  previousReason?: string;
  files: { write(p: string, c: string): Promise<void> };
  form(id: string, o?: { message?: string; default?: Record<string, unknown> }): unknown;
};

const nn = (n: number) => String(n).padStart(2, "0");

// The breakdown as a numbered list: title, blocked by, what it delivers; then the source's three questions.
export function Quiz(ctx: Ctx) {
  const list: Ticket[] = ctx.variables.ticketList ?? [];
  const title = (n: number) => list.find((t) => t.n === n)?.title ?? `ticket ${n}`;
  const lines = list.map((t) =>
    `${t.n}. ${t.title}\n   Blocked by: ${t.blockedBy.length ? t.blockedBy.map((b) => `${b} (${title(b)})`).join(", ") : "none"}\n   What it delivers: ${t.delivers}`);
  const note = ctx.variables.note ? `${ctx.variables.note}\n\n` : "";
  ctx.form("breakdown", {
    message: `${note}Proposed breakdown:\n\n${lines.join("\n")}\n\n` +
      "Does the granularity feel right (too coarse / too fine)? Are the blocking edges correct: does each ticket only depend on tickets that genuinely gate it? Should any tickets be merged or split further? Approve, or say what to change.",
  });
}

// The local ticket template, one file per ticket, numbered from 01 in dependency order (the tickets' own order).
export async function PublishLocal(ctx: Ctx) {
  const list: Ticket[] = ctx.variables.ticketList ?? [];
  const slug: string = ctx.variables.featureName;
  const label: string = ctx.variables.readyLabel ?? "ready-for-agent";
  const byN = new Map(list.map((t) => [t.n, t]));
  const written: string[] = [];
  for (const t of list) {
    const blocked = t.blockedBy.length ? t.blockedBy.map((b) => `${nn(b)}: ${byN.get(b)?.title ?? ""}`).join(", ") : "None (can start immediately)";
    const snippet = t.snippet ? `\n(from a prototype)\n\n\`\`\`\n${t.snippet.trim()}\n\`\`\`\n` : "";
    const body = `# ${nn(t.n)}: ${t.title}\n\n**What to build:** ${t.delivers}\n\n**Blocked by:** ${blocked}\n\n**Status:** ${label}\n\n` +
      `${t.criteria.map((c) => `- [ ] ${c}`).join("\n")}\n${snippet}`;
    const path = `.scratch/${slug}/issues/${nn(t.n)}-${t.slug}.md`;
    await ctx.files.write(path, body);
    written.push(path);
  }
  ctx.variables.written = written;
}
