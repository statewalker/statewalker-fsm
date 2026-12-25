type Ticket = {
  number: number;
  title: string;
  kind: string;
  blockedBy: number[];
  delivers: string;
  criteria: string[];
};
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  previousReason?: string;
  files: { write(p: string, c: string): Promise<void> };
  form(
    id: string,
    overrides?: {
      message?: string;
      default?: Record<string, unknown>;
      display?: { kind: "file"; path: string; label?: string };
    },
  ): unknown;
};

const NOTICE =
  "No issue tracker was configured. Run /setup-matt-pocock-skills to configure the tracker and the triage labels, or name the tracker here: local (one file per ticket under .scratch/) or the issue tracker's location.";

export function AskTracker(ctx: Ctx) {
  const note = ctx.variables.trackerNote;
  ctx.form("tracker", { message: note ? `${note} ${NOTICE}` : undefined });
}

export function Quiz(ctx: Ctx) {
  const note = ctx.variables.quizNote;
  ctx.form("breakdown", {
    message: note || undefined,
    display: { kind: "file", path: "breakdown.md", label: "The proposed tickets" },
  });
}

const pad = (n: number) => String(n).padStart(2, "0");
const slugOf = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "") || "ticket";

export async function WriteLocal(ctx: Ctx) {
  const tickets: Ticket[] = ctx.variables.ticketList ?? [];
  const feature: string = ctx.variables.slug;
  const label: string = ctx.variables.readyLabel ?? "ready-for-agent";
  const byNumber = new Map(tickets.map((t) => [t.number, t]));
  const written: string[] = [];
  for (const t of tickets) {
    const blockers = t.blockedBy.length
      ? t.blockedBy.map((b) => `${pad(b)} (${byNumber.get(b)?.title ?? "?"})`).join(", ")
      : "None (can start immediately)";
    const body = [
      `# ${pad(t.number)}: ${t.title}`,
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
    const path = `.scratch/${feature}/issues/${pad(t.number)}-${slugOf(t.title)}.md`;
    await ctx.files.write(path, body);
    written.push(path);
  }
  ctx.variables.written = written;
}
