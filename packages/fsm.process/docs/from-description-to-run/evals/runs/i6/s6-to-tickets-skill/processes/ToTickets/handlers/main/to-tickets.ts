// ToTickets's handlers: the user's two forms and the local publishing.
type Ticket = { n: number; title: string; kind?: string; blockedBy?: number[]; delivers?: string; criteria?: string[] };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  previousReason?: string;
  files: { write(p: string, c: string): Promise<void> };
  form(
    id: string,
    overrides?: { message?: string; default?: Record<string, unknown>; display?: { kind: "file"; path: string; label?: string } },
  ): unknown;
};

const NOTICE =
  "The issue tracker and triage label vocabulary were not provided. Run /setup-matt-pocock-skills, then give the tracker it set up (local, github or linear; a real tracker needs its location).";
const READY = "ready-for-agent";

export function AskTracker(ctx: Ctx) {
  ctx.form("tracker", {
    message: ctx.previousReason ? `${ctx.previousReason} ${NOTICE}` : NOTICE,
    default: { readyLabel: ctx.variables.readyLabel ?? READY },
  });
}

export function Quiz(ctx: Ctx) {
  ctx.form("breakdown", { display: { kind: "file", path: "breakdown.md", label: "Proposed breakdown" } });
}

export async function PublishLocal(ctx: Ctx) {
  const tickets: Ticket[] = ctx.variables.tickets ?? [];
  const slug: string = ctx.variables.featureSlug ?? "feature";
  const label: string = ctx.variables.readyLabel ?? READY;
  const nn = (n: number) => String(n).padStart(2, "0");
  const kebab = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const byN = new Map(tickets.map((t) => [t.n, t]));
  const paths: string[] = [];
  for (const t of [...tickets].sort((a, b) => a.n - b.n)) {
    const blockers = (t.blockedBy ?? []).map((b) => `${nn(b)}: ${byN.get(b)?.title ?? "?"}`);
    const text = [
      `# ${nn(t.n)}: ${t.title}`,
      "",
      `**What to build:** ${t.delivers ?? ""}`,
      "",
      `**Blocked by:** ${blockers.length ? blockers.join(", ") : "None (can start immediately)"}`,
      "",
      `**Status:** ${label}`,
      "",
      ...(t.criteria ?? []).map((c) => `- [ ] ${c}`),
      "",
    ].join("\n");
    const path = `.scratch/${slug}/issues/${nn(t.n)}-${kebab(t.title)}.md`;
    await ctx.files.write(path, text);
    paths.push(path);
  }
  ctx.variables.published = paths;
}
