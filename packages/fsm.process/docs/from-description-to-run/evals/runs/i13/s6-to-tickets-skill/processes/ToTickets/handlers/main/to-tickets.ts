type Ticket = { number: number; title: string; kind: string; blockedBy: number[]; delivers: string; criteria: string[] };
type Ctx = {
  variables: Record<string, any>;
  files: { write(p: string, c: string): Promise<void> };
  form(id: string, overrides?: { message?: string; default?: Record<string, unknown>; display?: { kind: "file"; path: string; label?: string } }): unknown;
};

const nn = (n: number) => String(n).padStart(2, "0");
const slugOf = (title: string) => title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48).replace(/-+$/, "");

export function AskSetup(ctx: Ctx) {
  ctx.form("setup");
}

export async function Quiz(ctx: Ctx) {
  const list: Ticket[] = ctx.variables.ticketList ?? [];
  const byTitle = (n: number) => `${n}. ${list.find((t) => Number(t.number) === Number(n))?.title ?? "?"}`;
  const lines = list.map((t) =>
    [`${t.number}. **${t.title}** (${t.kind})`,
     `   - Blocked by: ${t.blockedBy.length ? t.blockedBy.map(byTitle).join("; ") : "None (can start immediately)"}`,
     `   - What it delivers: ${t.delivers}`].join("\n"));
  await ctx.files.write("breakdown.md", `# Proposed breakdown\n\n${lines.join("\n")}\n`);
  ctx.form("breakdown", { message: ctx.variables.note || undefined, display: { kind: "file", path: "breakdown.md", label: "The proposed tickets" } });
}

export async function WriteLocal(ctx: Ctx) {
  const list: Ticket[] = ctx.variables.ticketList ?? [];
  const label = ctx.variables.readyLabel ?? "ready-for-agent";
  const written: string[] = [];
  for (const t of list) {
    const blocked = t.blockedBy.length
      ? t.blockedBy.map((b) => `${nn(b)} (${list.find((o) => Number(o.number) === Number(b))?.title})`).join(", ")
      : "None (can start immediately)";
    const body = [`# ${nn(t.number)}: ${t.title}`, "", `**What to build:** ${t.delivers}`, "", `**Blocked by:** ${blocked}`, "",
      `**Status:** ${label}`, "", ...t.criteria.map((c) => `- [ ] ${c}`), ""].join("\n");
    const path = `.scratch/${ctx.variables.slug}/issues/${nn(t.number)}-${slugOf(t.title)}.md`;
    await ctx.files.write(path, body);
    written.push(path);
  }
  ctx.variables.written = written;
}

export function RenderIssues(ctx: Ctx) {
  const list: Ticket[] = ctx.variables.ticketList ?? [];
  const parent = String(ctx.variables.parentIssue ?? "").replace(/[#"'\s]/g, "");
  ctx.variables.issueBodies = list.map((t) => ({
    number: t.number,
    title: t.title,
    blockedBy: t.blockedBy,
    body: [...(parent ? ["## Parent", "", `#${parent}`, ""] : []), "## What to build", "", t.delivers, "",
      "## Acceptance criteria", "", ...t.criteria.map((c) => `- [ ] ${c}`), ""].join("\n"),
  }));
}
