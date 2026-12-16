// ToTickets handlers: the two forms, and PublishLocal, which writes one file per ticket (the local
// tracker) in dependency order, blockers first.
type Ticket = { id: number; title: string; kind?: string; blockedBy?: number[]; delivers?: string; criteria?: string[] };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  previousReason?: string;
  files: { read(p: string): Promise<string | undefined>; write(p: string, c: string): Promise<void> };
  form(id: string, overrides?: { message?: string; default?: Record<string, unknown>; display?: { kind: "file"; path: string; label?: string } }): unknown;
  show(key: string, content: string): void;
};

const SETUP_NOTICE =
  "No issue tracker or triage label vocabulary is configured: run /setup-matt-pocock-skills. Until then the tickets are written as local files under .scratch/.";

export function AskSource(ctx: Ctx) {
  if (!ctx.variables.tracker) ctx.show("notice", SETUP_NOTICE);
  ctx.form("source", ctx.previousReason ? { message: `${ctx.previousReason} What should be broken into tickets?` } : undefined);
}

export function Quiz(ctx: Ctx) {
  ctx.form("review", { display: { kind: "file", path: "breakdown.md", label: "Proposed tickets" } });
}

const slug = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48) || "ticket";

/** The tickets blockers first ("the frontier"), ties kept in the drafted order. */
function frontierOrder(tickets: Ticket[]): Ticket[] {
  const out: Ticket[] = [];
  const done = new Set<number>();
  while (out.length < tickets.length) {
    const next = tickets.find((t) => !done.has(t.id) && (t.blockedBy ?? []).every((b) => done.has(b)));
    if (!next) break; // CheckEdges guarantees there is none left
    done.add(next.id);
    out.push(next);
  }
  return out;
}

export async function PublishLocal(ctx: Ctx) {
  const tickets: Ticket[] = ctx.variables.tickets ?? [];
  const feature = slug(ctx.variables.featureSlug ?? "feature");
  const label = ctx.variables.triageLabel || "ready-for-agent";
  const ordered = frontierOrder(tickets);
  const number = new Map(ordered.map((t, i) => [t.id, String(i + 1).padStart(2, "0")]));
  const paths: string[] = [];
  for (const t of ordered) {
    const nn = number.get(t.id)!;
    const blockers = (t.blockedBy ?? []).map((b) => `${number.get(b)} (${tickets.find((x) => x.id === b)?.title})`);
    const text = [
      `# ${nn}: ${t.title}`,
      "",
      `**What to build:** ${t.delivers ?? ""}`,
      "",
      `**Blocked by:** ${blockers.length ? blockers.join(", ") : "None (can start immediately)"}`,
      "",
      `**Status:** ${label}`,
      "",
      ...(t.criteria?.length ? t.criteria : ["Demoable end to end"]).map((c) => `- [ ] ${c}`),
      "",
    ].join("\n");
    const path = `.scratch/${feature}/issues/${nn}-${slug(t.title)}.md`;
    await ctx.files.write(path, text);
    paths.push(path);
  }
  ctx.variables.publishedFiles = paths;
}
