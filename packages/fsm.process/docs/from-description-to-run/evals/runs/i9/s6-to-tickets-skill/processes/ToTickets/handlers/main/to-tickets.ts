// Handlers of ToTickets: the user's forms and the local ticket files.
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  previousReason?: string;
  files: { read(p: string): Promise<string | undefined>; write(p: string, c: string): Promise<void>; exists(p: string): Promise<boolean> };
  form(id: string, overrides?: { message?: string; default?: Record<string, unknown>; display?: { kind: "file"; path: string; label?: string } }): unknown;
};
type Ticket = { n: number; title: string; kind: string; blockedBy: number[]; delivers: string; criteria: string[] };

export function AskSetup(ctx: Ctx) {
  const note = ctx.variables.setupNote ? `\n\n${ctx.variables.setupNote}` : "";
  ctx.form("setup", {
    message: `The issue tracker and triage label vocabulary were not provided. Run /setup-matt-pocock-skills to configure them, or name the tracker here.${note}`,
    default: ctx.variables.tracker ? { tracker: ctx.variables.tracker } : undefined,
  });
}

export function Quiz(ctx: Ctx) {
  const note = ctx.variables.quizNote ? `\n\n${ctx.variables.quizNote}` : "";
  ctx.form("breakdown", {
    message:
      "Here is the proposed breakdown (numbered; each ticket with its title, what blocks it and what it delivers).\n" +
      "- Does the granularity feel right? (too coarse / too fine)\n" +
      "- Are the blocking edges correct: does each ticket only depend on tickets that genuinely gate it?\n" +
      "- Should any tickets be merged or split further?" + note,
    display: { kind: "file", path: "breakdown.md", label: "Proposed breakdown" },
  });
}

const pad = (n: number) => String(n).padStart(2, "0");
const kebab = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "ticket";

export async function WriteFiles(ctx: Ctx) {
  const raw = ctx.variables.tickets;
  const tickets: Ticket[] = typeof raw === "string" ? JSON.parse(raw) : raw;
  const slug: string = ctx.variables.slug;
  const label: string = ctx.variables.readyLabel ?? "ready-for-agent";
  const byNumber = new Map(tickets.map((t) => [Number(t.n), t]));
  const written: string[] = [];
  for (const t of tickets) {   // numbered from 01 in dependency order (Draft's check: every blocker is numbered lower)
    const n = Number(t.n);
    const blockers = (t.blockedBy ?? []).map(Number);
    const blockedBy = blockers.length
      ? blockers.map((b) => `${pad(b)}: ${byNumber.get(b)?.title ?? "?"}`).join(", ")
      : "None (can start immediately)";
    const text = [
      `# ${pad(n)}: ${t.title}`, "",
      `**What to build:** ${t.delivers}`, "",
      `**Blocked by:** ${blockedBy}`, "",
      `**Status:** ${label}`, "",
      ...t.criteria.map((c) => `- [ ] ${c}`), "",
    ].join("\n");
    const path = `.scratch/${slug}/issues/${pad(n)}-${kebab(t.title)}.md`;
    await ctx.files.write(path, text);
    written.push(path);
  }
  ctx.variables.written = written;
}
