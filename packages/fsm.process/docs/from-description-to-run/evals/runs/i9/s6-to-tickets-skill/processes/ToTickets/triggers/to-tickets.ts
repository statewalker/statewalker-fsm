// Triggers of ToTickets: one per leaf.
import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };
type Ticket = { n: number; title: string; kind: string; blockedBy: number[]; delivers: string; criteria: string[] };

const parse = (v: unknown): any => {
  if (typeof v !== "string") return v;
  try { return JSON.parse(v); } catch { return undefined; }
};
const KINDS = ["prefactor", "slice", "expand", "migrate", "contract", "integrate"];
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
// Text as a reader sees it: Markdown marks, curly quotes and spacing do not count.
const plain = (s: string) => s.replace(/[`*_]/g, "").replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/\s+/g, " ").trim().toLowerCase();

// What is wrong with a breakdown, or "" when nothing is.
function problems(raw: unknown, slug: unknown, breakdown: string): string {
  const tickets = parse(raw) as Ticket[] | undefined;
  if (!Array.isArray(tickets) || tickets.length === 0) return "tickets is not a non-empty JSON array of tickets.";
  if (typeof slug !== "string" || !SLUG.test(slug)) return `slug "${String(slug)}" is not a kebab-case feature slug.`;
  const out: string[] = [];
  const shown = plain(breakdown);
  tickets.forEach((t, i) => {
    const n = Number(t?.n);
    if (n !== i + 1) out.push(`ticket at position ${i + 1} is numbered ${t?.n}: number the tickets 1, 2, 3… in order`);
    if (!String(t?.title ?? "").trim()) out.push(`ticket ${n} has no title`);
    if (!String(t?.delivers ?? "").trim()) out.push(`ticket ${n} does not say what it delivers`);
    if (!Array.isArray(t?.criteria) || !t.criteria.some((c) => String(c).trim())) out.push(`ticket ${n} has no acceptance criterion`);
    if (!KINDS.includes(t?.kind)) out.push(`ticket ${n} has kind "${t?.kind}", not one of ${KINDS.join(", ")}`);
    const by = Array.isArray(t?.blockedBy) ? t.blockedBy.map(Number) : undefined;
    if (!by) out.push(`ticket ${n} has no blockedBy list`);
    else for (const b of by) if (!(b >= 1 && b < n)) out.push(`ticket ${n} is blocked by ${b}, which is not numbered before it: number blockers first`);
    if (t?.title && !shown.includes(plain(String(t.title)))) out.push(`breakdown.md does not show ticket ${n} "${t.title}"`);
  });
  const firstOther = tickets.findIndex((t) => t?.kind !== "prefactor");
  if (firstOther >= 0 && tickets.slice(firstOther).some((t) => t?.kind === "prefactor"))
    out.push("a prefactor ticket comes after other work: prefactoring is done first");
  const nums = (k: string) => tickets.filter((t) => t?.kind === k).map((t) => Number(t.n));
  const expand = nums("expand"), migrate = nums("migrate");
  for (const t of tickets) {
    const by = (Array.isArray(t?.blockedBy) ? t.blockedBy : []).map(Number);
    if (t?.kind === "migrate" && !expand.some((e) => by.includes(e))) out.push(`migrate batch ${t.n} is not blocked by the expand`);
    if ((t?.kind === "contract" || t?.kind === "integrate") && !migrate.every((m) => by.includes(m)))
      out.push(`${t.kind} ticket ${t.n} is not blocked by every migrate batch (${migrate.join(", ")})`);
  }
  if (migrate.length && !expand.length) out.push("migrate batches without an expand ticket");
  return out.join("; ");
}

export const Configured = observe({ watch: ["state:visit", "var:tracker", "var:trackerPath"], }, (d) => {
  const tracker = d.get("var:tracker");
  const path = String(d.get("var:trackerPath") ?? "").trim();
  return tracker === "local" || (tracker === "github" && path) ? "given" : "missing";
});

export const AskSetup = observe({ watch: ["form:setup"] }, (d) => {
  const r = d.get("form:setup") as Request | undefined;
  if (r?.status === "declined") return { event: "notConfigured", assign: { setupAnswer: "declined" } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  const path = String(v.trackerPath ?? "").trim();
  if (v.tracker === "github" && !path)
    return { event: "unusable", assign: { setupAnswer: "unusable", setupNote: "A github tracker needs its folder: fill in Tracker folder." } };
  return {
    event: "configured",
    assign: { tracker: v.tracker, trackerPath: path || undefined, setupAnswer: "answered", setupNote: "" },
  };
});

export const Gather = observe({ watch: ["file:/context.md", "var:referenceKind", "var:parentIssue"] }, (d) => {
  const context = d.get("file:/context.md") as string | undefined;
  const kind = String(d.get("var:referenceKind") ?? "").replace(/["'\s]/g, "");
  const parent = String(d.get("var:parentIssue") ?? "").replace(/["'#\s]/g, "");
  if (!context?.trim() || !["none", "spec", "issue"].includes(kind)) return "failed";
  if (kind === "issue" && !/^\d+$/.test(parent)) return "failed";
  return { event: "gathered", assign: { parent: kind === "issue" ? parent : "" } };
});

export const ExploreNeeded = observe({ watch: ["state:visit", "var:codebaseNotes"] }, (d) =>
  String(d.get("var:codebaseNotes") ?? "").trim()
    ? { event: "skip", assign: { tries: 0 } }
    : { event: "explore", assign: { tries: 0 } },
);

export const Explore = observe({ watch: ["file:/exploration.md"] }, (d) => {
  const text = (d.get("file:/exploration.md") as string | undefined) ?? "";
  return ["## Glossary", "## ADRs", "## Prefactoring"].every((h) => text.includes(h))
    ? { event: "explored", assign: { tries: 0 } }
    : "failed";
});

export const Draft = observe({ watch: ["file:/breakdown.md", "var:tickets", "var:slug", "var:tries"] }, (d) => {
  const breakdown = d.get("file:/breakdown.md") as string | undefined;
  const tickets = d.get("var:tickets");
  if (breakdown === undefined || tickets === undefined) return undefined;
  const wrong = problems(tickets, d.get("var:slug"), breakdown);
  if (!wrong) return "drafted";
  const tries = Number(d.get("var:tries") ?? 0) + 1;
  if (tries >= 3) return { event: "failed", assign: { tries, lastProblem: wrong } };
  return { event: "retry", facts: { reason: `The breakdown breaks the ticket rules: ${wrong}.` }, assign: { tries, lastProblem: wrong } };
});

export const Quiz = observe({ watch: ["form:breakdown"] }, (d) => {
  const r = d.get("form:breakdown") as Request | undefined;
  if (r?.status === "declined") return { event: "cancelled", assign: { quizAnswer: "declined" } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "approve") return { event: "approve", assign: { quizAnswer: "approve", quizNote: "" } };
  const feedback = String(v.feedback ?? "").trim();
  if (!feedback)
    return { event: "unclear", assign: { quizAnswer: "unclear", quizNote: "Say what to change: the granularity, an edge, a merge or a split." } };
  return { event: "revise", facts: { reason: feedback }, assign: { quizAnswer: "revise", quizNote: "", feedback, tries: 0 } };
});

export const Route = observe({ watch: ["state:visit", "var:tracker"] }, (d) =>
  d.get("var:tracker") === "github" ? "github" : "local",
);

export const WriteFiles = observe({ watch: ["var:written", "var:tickets"] }, (d) => {
  const written = d.get("var:written") as string[] | undefined;
  const tickets = parse(d.get("var:tickets")) as unknown[] | undefined;
  return Array.isArray(written) && Array.isArray(tickets) && written.length === tickets.length ? "published" : undefined;
});

export const PublishIssues = observe({ watch: ["var:issueIds", "var:tickets", "file:/published.md"] }, (d) => {
  const ids = parse(d.get("var:issueIds")) as Record<string, unknown> | undefined;
  const tickets = parse(d.get("var:tickets")) as Ticket[] | undefined;
  if (!ids || typeof ids !== "object" || !Array.isArray(tickets)) return "failed";
  const issues: Record<string, string> = {};
  for (const t of tickets) {
    const id = String(ids[String(t.n)] ?? "").replace(/["'#\s]/g, "");
    if (!/^\d+$/.test(id)) return { event: "failed", assign: { missingIssue: t.n } };
    issues[String(t.n)] = id;
  }
  return { event: "published", assign: { issues } };
});
