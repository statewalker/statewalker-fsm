// ToTickets handlers: the people's steps (AskPlan, Quiz) and the local publishing (WriteFiles).
type Ticket = { n: number; title: string; slug: string; blockedBy: number[]; delivers?: string; criteria?: string[] };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  previousReason?: string;
  files: { read(p: string): Promise<string | undefined>; write(p: string, c: string): Promise<void>; exists(p: string): Promise<boolean> };
  form(id: string, overrides?: { message?: string; display?: { kind: "file"; path: string; label?: string } }): unknown;
};

const ASK_PLAN = "Which plan, spec or issue should be broken into tickets? Paste it, or give a spec path / issue reference.";

export function AskPlan(ctx: Ctx) {
  ctx.form("plan", { message: ctx.previousReason ? `${ctx.previousReason}\n\n${ASK_PLAN}` : ASK_PLAN });
}

export function Quiz(ctx: Ctx) {
  ctx.form("breakdown", { display: { kind: "file", path: "breakdown.md", label: `Proposed breakdown (round ${ctx.variables.round ?? 1})` } });
}

const DEFAULT_LABEL = "ready-for-agent"; // the source's label when none is configured
const pad = (n: number) => String(n).padStart(2, "0");

/** The local ticket template of the source, one file per ticket. */
function renderTicket(t: Ticket, all: Ticket[], label = DEFAULT_LABEL): string {
  const blockers = (t.blockedBy ?? []).map((b) => {
    const o = all.find((x) => x.n === b);
    return `${pad(b)}: ${o?.title ?? "?"}`;
  });
  const criteria = (t.criteria?.length ? t.criteria : ["The behaviour above works end to end"]).map((c) => `- [ ] ${c}`);
  return [
    `# ${pad(t.n)}: ${t.title}`,
    "",
    `**What to build:** ${t.delivers ?? t.title}`,
    "",
    `**Blocked by:** ${blockers.length ? blockers.join(", ") : "None (can start immediately)"}`,
    "",
    `**Status:** ${label}`,
    "",
    ...criteria,
    "",
  ].join("\n");
}

export async function WriteFiles(ctx: Ctx) {
  const tickets: Ticket[] = ctx.variables.tickets ?? [];
  const slug: string = ctx.variables.featureSlug || ctx.variables.feature || "feature";
  const paths: string[] = [];
  for (const t of tickets) {
    const path = `.scratch/${slug}/issues/${pad(t.n)}-${t.slug}.md`;
    await ctx.files.write(path, renderTicket(t, tickets, ctx.variables.label || DEFAULT_LABEL));
    paths.push(path);
  }
  ctx.variables.issueFiles = paths;
}
