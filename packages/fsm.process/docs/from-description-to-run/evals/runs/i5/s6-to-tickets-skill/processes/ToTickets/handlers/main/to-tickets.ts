type Ctx = {
  variables: Record<string, any>;
  visit: number;
  previousReason?: string;
  files: {
    read(p: string): Promise<string | undefined>;
    write(p: string, c: string): Promise<void>;
    exists(p: string): Promise<boolean>;
  };
  form(
    id: string,
    o?: {
      message?: string;
      default?: Record<string, unknown>;
      display?: { kind: "file"; path: string; label?: string };
    },
  ): unknown;
  show(key: string, content: string): void;
};
type Ticket = {
  id: string;
  title: string;
  slug?: string;
  blockedBy?: string[];
  delivers?: string;
  criteria?: string[];
};
type Ordered = { id: string; number: string; slug: string; title: string; blockedBy: string[] };

const READY = "ready-for-agent";
const pad = (n: number) => String(n).padStart(2, "0");
const slugify = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48) || "ticket";

export function AskSetup(ctx: Ctx) {
  ctx.show(
    "notice",
    "The issue tracker and triage label vocabulary were not provided. Run /setup-matt-pocock-skills, then tell me what it configured.",
  );
  ctx.form("setup", {
    message: ctx.previousReason
      ? `${ctx.previousReason} Which tracker did /setup-matt-pocock-skills configure?`
      : "Run /setup-matt-pocock-skills first. Which tracker did it configure?",
    default: ctx.variables.tracker,
  });
}

// Checks the blocking edges and numbers the tickets in dependency order (blockers first).
export async function Order(ctx: Ctx) {
  const visit = ctx.visit;
  const text = await ctx.files.read("tickets.json");
  let tickets: Ticket[] = [];
  try {
    const parsed = JSON.parse(text ?? "");
    tickets = Array.isArray(parsed) ? parsed : parsed.tickets;
    if (!Array.isArray(tickets) || tickets.length === 0) throw new Error("no tickets");
  } catch {
    ctx.variables.orderCheck = { visit, ok: false, reason: "tickets.json is missing, is not JSON, or lists no tickets." };
    return;
  }
  const ids = new Set(tickets.map((t) => t.id));
  for (const t of tickets)
    for (const b of t.blockedBy ?? [])
      if (!ids.has(b)) {
        ctx.variables.orderCheck = { visit, ok: false, reason: `Ticket ${t.id} is blocked by ${b}, which is not a ticket of the breakdown.` };
        return;
      }
  // Kahn's algorithm, keeping the draft's order among ready tickets
  const done: Ticket[] = [];
  const left = [...tickets];
  while (left.length) {
    const i = left.findIndex((t) => (t.blockedBy ?? []).every((b) => done.some((x) => x.id === b)));
    if (i < 0) {
      ctx.variables.orderCheck = {
        visit,
        ok: false,
        reason: `The blocking edges form a cycle among tickets ${left.map((t) => t.id).join(", ")}: every ticket must only depend on tickets that genuinely gate it.`,
      };
      return;
    }
    done.push(left.splice(i, 1)[0]);
  }
  const num = new Map(done.map((t, i) => [t.id, pad(i + 1)]));
  const order: Ordered[] = done.map((t) => ({
    id: t.id,
    number: num.get(t.id)!,
    slug: slugify(t.slug ?? t.title),
    title: t.title,
    blockedBy: (t.blockedBy ?? []).map((b) => num.get(b)!),
  }));
  ctx.variables.orderCheck = { visit, ok: true, order };
}

export function Quiz(ctx: Ctx) {
  ctx.form("breakdown", {
    message: ctx.previousReason
      ? `Revised after: ${ctx.previousReason}. Does the granularity feel right? Are the blocking edges correct? Merge or split any tickets?`
      : "Does the granularity feel right (too coarse / too fine)? Are the blocking edges correct? Should any tickets be merged or split?",
    display: { kind: "file", path: "breakdown.md", label: "Proposed breakdown" },
  });
}

export async function WriteLocal(ctx: Ctx) {
  const parsed = JSON.parse((await ctx.files.read("tickets.json")) ?? "[]");
  const all: Ticket[] = Array.isArray(parsed) ? parsed : (parsed.tickets ?? []);
  const byId = new Map(all.map((t) => [t.id, t]));
  const order: Ordered[] = ctx.variables.order ?? [];
  const titleOf = new Map(order.map((o) => [o.number, o.title]));
  const feature = slugify(ctx.variables.featureSlug ?? "feature");
  const ready = ctx.variables.tracker?.readyLabel || READY;
  const written: string[] = [];
  for (const o of order) {
    const t = byId.get(o.id);
    const blocked = o.blockedBy.length
      ? o.blockedBy.map((n) => `${n} (${titleOf.get(n)})`).join(", ")
      : "None (can start immediately)";
    const criteria = (t?.criteria?.length ? t.criteria : ["Works end to end as described"])
      .map((c) => `- [ ] ${c}`)
      .join("\n");
    const body = [
      `# ${o.number}: ${o.title}`,
      "",
      `**What to build:** ${t?.delivers ?? ""}`,
      "",
      `**Blocked by:** ${blocked}`,
      "",
      `**Status:** ${ready}`,
      "",
      criteria,
      "",
    ].join("\n");
    const path = `.scratch/${feature}/issues/${o.number}-${o.slug}.md`;
    await ctx.files.write(path, body);
    written.push(path);
  }
  ctx.variables.publishedFiles = written;
}
