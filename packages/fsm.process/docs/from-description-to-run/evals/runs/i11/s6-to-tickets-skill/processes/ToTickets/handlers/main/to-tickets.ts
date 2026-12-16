// ToTickets handlers: the two forms, and the code states that render the approved tickets
// (local files at computed paths; issue bodies for the tracker).
type Ticket = { n: number; slug: string; title: string; kind: string; delivers: string; criteria: string[]; blockedBy: number[] };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  previousReason?: string;
  files: { read(p: string): Promise<string | undefined>; write(p: string, c: string): Promise<void>; exists(p: string): Promise<boolean> };
  form(id: string, overrides?: { message?: string; default?: Record<string, unknown>; display?: { kind: "file"; path: string; label?: string } }): unknown;
  show(key: string, content: string): void;
};

const QUESTIONS =
  "Does the granularity feel right (too coarse / too fine)? Are the blocking edges correct: does each ticket only depend on tickets that genuinely gate it? Should any tickets be merged or split further?";
const nn = (n: number) => String(n).padStart(2, "0");
const tickets = (ctx: Ctx): Ticket[] => (ctx.variables.ticketList ?? []) as Ticket[];
const titleOf = (ts: Ticket[], n: number) => ts.find((t) => Number(t.n) === Number(n))?.title ?? "?";

export function AskTracker(ctx: Ctx) {
  ctx.form("tracker");
}

export async function Quiz(ctx: Ctx) {
  const ts = tickets(ctx);
  const lines = ts.map((t) => {
    const blocked = t.blockedBy?.length ? t.blockedBy.map((b) => `${b}. ${titleOf(ts, b)}`).join("; ") : "None (can start immediately)";
    return `${t.n}. **${t.title}**\n   - **Blocked by:** ${blocked}\n   - **What it delivers:** ${t.delivers}`;
  });
  await ctx.files.write("breakdown.md", `# Proposed breakdown\n\n${lines.join("\n")}\n`);
  ctx.form("breakdown", {
    message: ctx.variables.note ? `${ctx.variables.note}\n\n${QUESTIONS}` : QUESTIONS,
    display: { kind: "file", path: "breakdown.md", label: "Proposed breakdown" },
  });
}

export async function WriteLocal(ctx: Ctx) {
  const ts = tickets(ctx);
  const slug = ctx.variables.slugName;
  const label = ctx.variables.readyLabel ?? "ready-for-agent";
  const paths: string[] = [];
  for (const t of ts) {
    const blocked = t.blockedBy?.length ? t.blockedBy.map((b) => `${nn(b)}: ${titleOf(ts, b)}`).join(", ") : "None (can start immediately)";
    const body =
      `# ${nn(t.n)}: ${t.title}\n\n**What to build:** ${t.delivers}\n\n**Blocked by:** ${blocked}\n\n**Status:** ${label}\n\n` +
      t.criteria.map((c) => `- [ ] ${c}`).join("\n") + "\n";
    const path = `.scratch/${slug}/issues/${nn(t.n)}-${t.slug}.md`;
    await ctx.files.write(path, body);
    paths.push(path);
  }
  ctx.variables.written = paths;
}

export function RenderIssues(ctx: Ctx) {
  const ref = String(ctx.variables.reference ?? "").trim();
  const m = /^#?(\d+)$/.exec(ref) ?? /\/issues\/(\d+)/.exec(ref);
  const parent = m ? m[1] : undefined;
  if (parent) ctx.variables.parentIssue = parent;
  ctx.variables.issueDrafts = tickets(ctx).map((t) => ({
    n: t.n,
    title: t.title,
    blockedBy: t.blockedBy ?? [],
    body:
      (parent ? `## Parent\n\n#${parent}\n\n` : "") +
      `## What to build\n\n${t.delivers}\n\n## Acceptance criteria\n\n` +
      t.criteria.map((c) => `- [ ] ${c}`).join("\n") + "\n",
  }));
}
