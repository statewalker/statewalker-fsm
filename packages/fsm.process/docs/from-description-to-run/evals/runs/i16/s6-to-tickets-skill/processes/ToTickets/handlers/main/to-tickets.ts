// ToTickets' handlers: forms open here; code states write through ctx only, setting values, never incrementing.
type Ticket = { n: number; title: string; kind: string; blockedBy: number[]; delivers: string; criteria: string[]; layers: string[]; verify: string };
type Ctx = {
  variables: Record<string, any>;
  previousReason?: string;
  files: { write(p: string, c: string): Promise<void> };
  form(id: string, o?: { message?: string; default?: Record<string, unknown> }): unknown;
};

const NOTICE = "No issue tracker is configured: run /setup-matt-pocock-skills, then say which tracker to use.";
const pad = (n: number) => String(n).padStart(2, "0");
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "ticket";
const issueOf = (ref: unknown) => { const m = /^#?(\d+)$|\/issues\/(\d+)\b/.exec(String(ref ?? "").trim()); return m ? Number(m[1] ?? m[2]) : undefined; };

export function Configure(ctx: Ctx) {
  const note = ctx.variables.note;
  ctx.form("tracker", { message: note ? `${note} ${NOTICE}` : undefined });
}

// The breakdown as a numbered list: title, blocked by, what it delivers (the source's three fields).
export function Quiz(ctx: Ctx) {
  const tickets: Ticket[] = ctx.variables.ticketList ?? [];
  const lines = tickets.map((t) =>
    `${t.n}. ${t.title} [${t.kind}]\n   Blocked by: ${t.blockedBy.length ? t.blockedBy.join(", ") : "none"}\n   Delivers: ${t.delivers}`);
  const note = ctx.variables.note ? `${ctx.variables.note}\n\n` : "";
  ctx.form("breakdown", {
    message: `${note}Proposed breakdown for ${ctx.variables.feature}:\n\n${lines.join("\n")}\n\n` +
      "Does the granularity feel right (too coarse / too fine)? Does each ticket only depend on tickets that genuinely gate it? Should any tickets be merged or split further? Approve, or say what to change.",
  });
}

// Local tracker: one file per ticket, numbered from 01 in dependency order (the Draft check numbers blockers first).
export async function WriteTickets(ctx: Ctx) {
  const tickets: Ticket[] = ctx.variables.ticketList ?? [];
  const byN = new Map(tickets.map((t) => [t.n, t]));
  const paths: string[] = [];
  for (const t of tickets) {
    const path = `.scratch/${ctx.variables.feature}/issues/${pad(t.n)}-${slug(t.title)}.md`;
    const blocked = t.blockedBy.length ? t.blockedBy.map((b) => `${pad(b)}: ${byN.get(b)?.title ?? ""}`).join(", ") : "None (can start immediately)";
    await ctx.files.write(path, [
      `# ${pad(t.n)}: ${t.title}`, "",
      `**What to build:** ${t.delivers}`, "",
      `**Blocked by:** ${blocked}`, "",
      `**Status:** ${ctx.variables.readyLabel}`, "",
      ...t.criteria.map((c) => `- [ ] ${c}`), "",
    ].join("\n"));
    paths.push(path);
  }
  ctx.variables.ticketFiles = paths;
}

// A real tracker: every body drafted before anything is published (the agent adds ## Blocked by only without native edges).
export function RenderIssues(ctx: Ctx) {
  const tickets: Ticket[] = ctx.variables.ticketList ?? [];
  const parent = issueOf(ctx.variables.reference);
  ctx.variables.issueDrafts = tickets.map((t) => ({
    n: t.n,
    title: t.title,
    blockedBy: t.blockedBy,
    body: [
      ...(parent !== undefined ? ["## Parent", "", `#${parent}`, ""] : []),
      "## What to build", "", t.delivers, "",
      "## Acceptance criteria", "", ...t.criteria.map((c) => `- [ ] ${c}`), "",
    ].join("\n"),
  }));
}
