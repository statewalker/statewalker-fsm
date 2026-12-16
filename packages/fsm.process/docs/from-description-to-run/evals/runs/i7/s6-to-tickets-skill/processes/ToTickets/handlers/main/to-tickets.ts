// Handlers of ToTickets: the two forms, and the local publish (code: one file per ticket from the template).
type Ticket = { n: number; title: string; slug: string; kind: string; blockedBy: number[]; delivers: string; criteria: string[] };
type Ctx = {
  variables: Record<string, any>;
  files: { read(p: string): Promise<string | undefined>; write(p: string, c: string): Promise<void> };
  form(id: string, o?: { message?: string; default?: Record<string, unknown>; display?: { kind: "file"; path: string; label?: string } }): unknown;
};

const SETUP_MESSAGE =
  "The issue tracker and triage label vocabulary were not provided. Run /setup-matt-pocock-skills, then give them here: local files, or an issue tracker with its location.";
const QUIZ_MESSAGE =
  "Does the granularity feel right (too coarse / too fine)? Are the blocking edges correct: does each ticket only depend on tickets that genuinely gate it? Should any tickets be merged or split further?";
const pad = (n: number) => String(n).padStart(2, "0");

export function AskSetup(ctx: Ctx) {
  const { tracker, trackerPath, readyLabel, setupNote } = ctx.variables;
  ctx.form("setup", {
    message: setupNote ? `${setupNote}\n\n${SETUP_MESSAGE}` : SETUP_MESSAGE,
    default: { ...(tracker ? { tracker } : {}), ...(trackerPath ? { trackerPath } : {}), readyLabel: readyLabel ?? "ready-for-agent" },
  });
}

export async function Quiz(ctx: Ctx) {
  const tickets: Ticket[] = JSON.parse((await ctx.files.read("breakdown.json")) ?? "{}").tickets ?? [];
  const byN = new Map(tickets.map((t) => [t.n, t]));
  const list = tickets
    .map((t) => {
      const blockers = t.blockedBy.length ? t.blockedBy.map((b) => `${b}. ${byN.get(b)?.title ?? "?"}`).join("; ") : "None (can start immediately)";
      return `${t.n}. **${t.title}** (${t.kind})\n   - Blocked by: ${blockers}\n   - What it delivers: ${t.delivers}`;
    })
    .join("\n");
  await ctx.files.write("breakdown.md", `# Proposed tickets (round ${ctx.variables.round ?? 1})\n\n${list}\n`);
  const note = ctx.variables.quizNote;
  ctx.form("quiz", {
    message: note ? `${note}\n\n${QUIZ_MESSAGE}` : QUIZ_MESSAGE,
    display: { kind: "file", path: "breakdown.md", label: "Proposed tickets" },
  });
}

export async function PublishLocal(ctx: Ctx) {
  const tickets: Ticket[] = JSON.parse((await ctx.files.read("breakdown.json")) ?? "{}").tickets ?? [];
  const byN = new Map(tickets.map((t) => [t.n, t]));
  const label = ctx.variables.readyLabel ?? "ready-for-agent";
  const paths: string[] = [];
  for (const t of tickets) {
    const path = `.scratch/${ctx.variables.feature}/issues/${pad(t.n)}-${t.slug}.md`;
    const blockers = t.blockedBy.length ? t.blockedBy.map((b) => `${pad(b)}: ${byN.get(b)?.title ?? "?"}`).join(", ") : "None (can start immediately)";
    const body = [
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
    await ctx.files.write(path, body);
    paths.push(path);
  }
  ctx.variables.published = paths;
}
