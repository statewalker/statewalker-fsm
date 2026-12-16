import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };
type Ticket = { n: number; title: string; slug?: string; kind: string; blockedBy: number[]; delivers: string; criteria: string[] };

const KINDS = ["slice", "prefactor", "expand", "migrate", "contract", "integrate"];
const REFERENCE = /^## Reference\b/m;
const SECTIONS = ["## Glossary", "## ADRs", "## Prefactoring"];
const MAX_TRIES = 3;
const COMPARE = (s: string) => s.replace(/[`*_#>\s]+/g, " ").trim().toLowerCase();

export const Gather = observe({ watch: ["file:/context.md", "var:reference"] }, (d) => {
  const text = d.get("file:/context.md") as string | undefined;
  if (!text) return undefined;
  const reference = d.get("var:reference") as string | undefined;
  if (reference && !REFERENCE.test(text)) return "failed";
  return "gathered";
});

export const NeedExplore = observe({ watch: ["var:alreadyExplored"] }, (d) =>
  d.get("var:alreadyExplored") === true
    ? { event: "skip", assign: { exploreRoute: "skip" } }
    : { event: "explore", assign: { exploreRoute: "explore" } },
);

export const Explore = observe({ watch: ["file:/exploration.md", "var:exploreTries"] }, (d) => {
  const text = (d.get("file:/exploration.md") as string | undefined) ?? "";
  const tries = ((d.get("var:exploreTries") as number | undefined) ?? 0) + 1;
  const lines = text.split("\n").map((l) => l.trim());
  const missing = SECTIONS.filter((s) => !lines.includes(s));
  if (!missing.length) return { event: "explored", assign: { exploreTries: 0 } };
  const reason = `exploration.md lacks the section(s) ${missing.join(", ")}: write each, saying "None found" when the codebase has none`;
  return tries >= MAX_TRIES
    ? { event: "checkFailed", assign: { exploreTries: tries, failure: `Explore: ${reason}` } }
    : { event: "incomplete", facts: { reason }, assign: { exploreTries: tries } };
});

function parse(v: unknown): unknown {
  return typeof v === "string" && /^[\[{]/.test(v.trim()) ? JSON.parse(v) : v;
}

function problems(list: unknown, breakdown: string, slug: unknown): string[] {
  const out: string[] = [];
  if (!Array.isArray(list) || list.length === 0) return ["tickets is not a non-empty array of tickets"];
  const tickets = list as Ticket[];
  tickets.forEach((t, i) => {
    const n = Number(t?.n);
    if (n !== i + 1) out.push(`ticket at position ${i + 1} is numbered ${t?.n}: number tickets 1, 2, 3… in order`);
    if (!String(t?.title ?? "").trim()) out.push(`ticket ${i + 1} has no title`);
    if (!String(t?.delivers ?? "").trim()) out.push(`ticket ${i + 1} does not say what it delivers`);
    if (!Array.isArray(t?.criteria) || !t.criteria.some((c) => String(c).trim())) out.push(`ticket ${i + 1} has no acceptance criteria`);
    if (!KINDS.includes(t?.kind)) out.push(`ticket ${i + 1} has kind ${t?.kind}, not one of ${KINDS.join(", ")}`);
    if (!Array.isArray(t?.blockedBy)) out.push(`ticket ${i + 1} has no blockedBy list`);
    for (const b of Array.isArray(t?.blockedBy) ? t.blockedBy.map(Number) : []) {
      if (!(b >= 1 && b <= tickets.length)) out.push(`ticket ${i + 1} is blocked by ${b}, which does not exist`);
      else if (b >= i + 1) out.push(`ticket ${i + 1} is blocked by ${b}, which does not come before it: number the tickets blockers first, with no cycle`);
    }
  });
  if (out.length) return out;
  const kind = (k: string) => tickets.filter((t) => t.kind === k).map((t) => t.n);
  const pre = kind("prefactor");
  for (const t of tickets) {
    if (t.kind === "prefactor" && t.blockedBy.some((b) => tickets[b - 1].kind !== "prefactor")) out.push(`prefactor ticket ${t.n} is blocked by a ticket that is not prefactoring: prefactoring comes first`);
    if (t.kind !== "prefactor" && pre.some((p) => p > t.n)) out.push(`ticket ${t.n} comes before prefactor ticket ${pre.find((p) => p > t.n)}: prefactoring comes first`);
  }
  const expand = kind("expand"), migrate = kind("migrate");
  for (const t of tickets) {
    if (t.kind === "migrate" && !t.blockedBy.some((b) => expand.includes(b))) out.push(`migrate ticket ${t.n} is not blocked by an expand ticket`);
    if ((t.kind === "contract" || t.kind === "integrate") && migrate.some((m) => !t.blockedBy.includes(m)))
      out.push(`${t.kind} ticket ${t.n} is not blocked by every migrate ticket (${migrate.join(", ")})`);
  }
  const shown = COMPARE(breakdown);
  for (const t of tickets) if (!shown.includes(COMPARE(t.title))) out.push(`breakdown.md does not name ticket ${t.n}, "${t.title}"`);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(String(slug ?? ""))) out.push(`featureSlug "${slug}" is not a kebab-case slug`);
  return out;
}

export const Draft = observe({ watch: ["file:/breakdown.md", "var:tickets", "var:featureSlug", "var:draftTries"] }, (d) => {
  const breakdown = d.get("file:/breakdown.md") as string | undefined;
  if (breakdown === undefined) return undefined;
  let list: unknown;
  try { list = parse(d.get("var:tickets")); } catch { list = undefined; }
  const found = problems(list, breakdown, d.get("var:featureSlug"));
  const tries = ((d.get("var:draftTries") as number | undefined) ?? 0) + 1;
  if (!found.length) return { event: "drafted", assign: { ticketList: list, draftTries: 0 } };
  const reason = found.join("; ");
  return tries >= MAX_TRIES
    ? { event: "checkFailed", assign: { draftTries: tries, failure: `Draft: ${reason}` } }
    : { event: "invalid", facts: { reason }, assign: { draftTries: tries } };
});

export const Quiz = observe({ watch: ["form:breakdown"] }, (d) => {
  const r = d.get("form:breakdown") as Request | undefined;
  if (r?.status === "declined") return { event: "cancelled", assign: { status: "cancelled" } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "approve") return { event: "approve", assign: { quizNote: "", status: "approved" } };
  const feedback = String(v.feedback ?? "").trim();
  if (!feedback)
    return { event: "unclear", assign: { quizNote: "You asked for a revision without saying what to change. Say which tickets to merge or split, which blocking edges are wrong, or whether the granularity is too coarse or too fine." } };
  return { event: "revise", facts: { reason: feedback }, assign: { feedback, draftTries: 0, quizNote: "" } };
});

export const CheckTracker = observe({ watch: ["var:tracker", "state:visit"] }, (d) => {
  const t = String(d.get("var:tracker") ?? "").trim().toLowerCase();
  if (t === "local") return { event: "local", assign: { trackerRoute: "local" } };
  if (t === "github") return { event: "github", assign: { trackerRoute: "github" } };
  return { event: "missing", assign: { trackerRoute: "missing" } };
});

export const AskTracker = observe({ watch: ["form:tracker"] }, (d) => {
  const r = d.get("form:tracker") as Request | undefined;
  if (r?.status === "declined") return { event: "unconfigured", assign: { status: "unconfigured" } };
  const t = r?.status === "answered" ? r.answer?.value?.tracker : undefined;
  return t ? { event: "configured", assign: { tracker: t } } : undefined;
});

export const WriteLocal = observe({ watch: ["var:written"] }, (d) => {
  const w = d.get("var:written") as string[] | undefined;
  return Array.isArray(w) && w.length ? { event: "published", assign: { status: "published" } } : undefined;
});

export const PublishIssues = observe({ watch: ["var:published", "var:ticketList", "file:/published.md"] }, (d) => {
  if (d.get("file:/published.md") === undefined) return undefined;
  const tickets = (d.get("var:ticketList") as Ticket[] | undefined) ?? [];
  let raw: unknown;
  try { raw = parse(d.get("var:published")); } catch { raw = undefined; }
  const entries = Array.isArray(raw) ? (raw as { ticket: unknown; issue: unknown }[]) : [];
  const byTicket = new Map<number, string>();
  for (const e of entries) {
    const id = String(e?.issue ?? "").replace(/["'\s#]/g, "");
    if (/^\d+$/.test(id)) byTicket.set(Number(String(e?.ticket).replace(/["'\s#]/g, "")), `#${id}`);
  }
  const posted = tickets.filter((t) => byTicket.has(t.n)).map((t) => ({ ticket: t.n, issue: byTicket.get(t.n) }));
  const missing = tickets.filter((t) => !byTicket.has(t.n)).map((t) => t.n);
  if (missing.length)
    return { event: "checkFailed", assign: { posted, status: "partial", failure: `PublishIssues: tickets ${missing.join(", ")} have no issue; the tracker holds ${posted.map((p) => p.issue).join(", ") || "none of them"}` } };
  return { event: "published", assign: { posted, status: "published" } };
});
