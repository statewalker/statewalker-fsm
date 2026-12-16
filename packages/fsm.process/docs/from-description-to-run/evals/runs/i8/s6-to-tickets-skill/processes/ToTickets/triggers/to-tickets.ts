// Triggers of ToTickets: one per leaf.
import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };
type Ticket = { number: number; title: string; kind: string; blockedBy: number[]; delivers: string; criteria: string[] };

const TRACKERS = ["local", "github"];
const KINDS = ["prefactor", "slice", "expand", "migrate", "contract", "integrate"];
const parse = (v: unknown): any => {
  if (typeof v !== "string") return v;
  try { return JSON.parse(v); } catch { return undefined; }
};
const text = (v: unknown) => typeof v === "string" && v.trim().length > 0;

export const CheckTracker = observe({ watch: ["var:tracker"] }, (d) =>
  TRACKERS.includes(d.get("var:tracker") as string) ? "given" : "missing",
);

export const AskTracker = observe({ watch: ["form:tracker"] }, (d) => {
  const r = d.get("form:tracker") as Request | undefined;
  if (r?.status === "declined") return { event: "notConfigured", assign: { status: "notConfigured" } };
  const choice = r?.status === "answered" ? r.answer?.value?.choice : undefined;
  return TRACKERS.includes(choice) ? { event: "chosen", assign: { tracker: choice } } : undefined;
});

export const CheckInput = observe({ watch: ["var:plan", "var:reference"] }, (d) =>
  text(d.get("var:plan")) || text(d.get("var:reference")) ? "given" : "missing",
);

export const AskPlan = observe({ watch: ["form:plan"] }, (d) => {
  const r = d.get("form:plan") as Request | undefined;
  if (r?.status === "declined") return { event: "cancelled", assign: { status: "noPlan" } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!text(v?.plan)) return undefined;
  return { event: "given", assign: { plan: v.plan, reference: text(v.reference) ? v.reference : "" } };
});

// The agent's results: context.md written, parentIssue a number or "none"; anything else fails.
export const Gather = observe({ watch: ["file:/context.md", "var:parentIssue"] }, (d) => {
  const context = d.get("file:/context.md") as string | undefined;
  const parent = String(d.get("var:parentIssue") ?? "");
  if (!text(context) || !/^(none|#?\d+)$/.test(parent)) return "failed";
  return "gathered";
});

// exploration.md has its three sections; entering the drafting loop resets its tries.
export const Explore = observe({ watch: ["file:/exploration.md"] }, (d) => {
  const doc = (d.get("file:/exploration.md") as string | undefined) ?? "";
  const ok = ["## Glossary", "## ADRs", "## Prefactoring"].every((h) => doc.includes(h));
  return ok ? { event: "explored", assign: { draftTries: 0 } } : "failed";
});

// The breakdown's checks (MAPPING 3d). A broken one goes back to the agent with the reason, at most three tries.
export const Draft = observe(
  { watch: ["var:tickets", "var:featureSlug", "file:/breakdown.md", "var:draftTries"] },
  (d) => {
    const tickets = parse(d.get("var:tickets")) as Ticket[] | undefined;
    const slug = d.get("var:featureSlug");
    const breakdown = (d.get("file:/breakdown.md") as string | undefined) ?? "";
    const problems: string[] = [];
    if (!Array.isArray(tickets) || tickets.length === 0) problems.push("tickets is not a non-empty list");
    else {
      const byNumber = new Map(tickets.map((t) => [Number(t.number), t]));
      tickets.forEach((t, i) => {
        const n = Number(t.number);
        if (n !== i + 1) problems.push(`ticket ${i + 1} is numbered ${t.number}: number them 1, 2, 3… in order`);
        if (!text(t.title) || !text(t.delivers)) problems.push(`ticket ${n} has no title or no "delivers"`);
        if (!Array.isArray(t.criteria) || t.criteria.length === 0) problems.push(`ticket ${n} has no acceptance criteria`);
        if (!KINDS.includes(t.kind)) problems.push(`ticket ${n} has kind "${t.kind}", not one of ${KINDS.join(", ")}`);
        for (const b of t.blockedBy ?? []) {
          if (!byNumber.has(Number(b))) problems.push(`ticket ${n} is blocked by ${b}, which does not exist`);
          else if (Number(b) >= n) problems.push(`ticket ${n} is blocked by ${b}, which does not come before it (blockers first, no cycle)`);
        }
        if (text(t.title) && !breakdown.includes(t.title)) problems.push(`breakdown.md does not show ticket ${n} "${t.title}"`);
      });
      const firstOther = tickets.findIndex((t) => t.kind !== "prefactor");
      if (firstOther >= 0 && tickets.slice(firstOther).some((t) => t.kind === "prefactor")) problems.push("a prefactor ticket comes after other work: prefactoring goes first");
      const migrates = tickets.filter((t) => t.kind === "migrate").map((t) => Number(t.number));
      const expands = tickets.filter((t) => t.kind === "expand").map((t) => Number(t.number));
      for (const t of tickets) {
        const blockers = (t.blockedBy ?? []).map(Number);
        if (t.kind === "migrate" && !blockers.some((b) => expands.includes(b))) problems.push(`migrate ticket ${t.number} is not blocked by an expand ticket`);
        if ((t.kind === "contract" || t.kind === "integrate") && migrates.some((m) => !blockers.includes(m)))
          problems.push(`${t.kind} ticket ${t.number} is not blocked by every migrate ticket (${migrates.join(", ")})`);
      }
    }
    if (!text(slug) || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug as string)) problems.push("featureSlug is not a kebab-case name");
    if (problems.length === 0) return "drafted";
    const tries = ((d.get("var:draftTries") as number | undefined) ?? 0) + 1;
    if (tries >= 3) return "failed";
    return { event: "invalid", facts: { reason: problems.join("; ") }, assign: { draftTries: tries } };
  },
);

export const Quiz = observe({ watch: ["form:review"] }, (d) => {
  const r = d.get("form:review") as Request | undefined;
  if (r?.status === "declined") return { event: "cancelled", assign: { status: "withdrawn" } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "approve") return { event: "approved", assign: { quizAnswer: v, note: "" } };
  if (!text(v.feedback))
    return { event: "unclear", assign: { quizAnswer: v, note: "You asked for changes: say which (granularity, blocking edges, merges or splits)." } };
  return { event: "revise", facts: { reason: v.feedback }, assign: { quizAnswer: v, note: "", draftTries: 0 } };
});

export const RouteTracker = observe({ watch: ["var:tracker"] }, (d) => (d.get("var:tracker") === "local" ? "local" : "remote"));

export const WriteFiles = observe({ watch: ["var:written"] }, (d) => {
  const written = d.get("var:written") as string[] | undefined;
  return written?.length ? { event: "published", assign: { publishedTo: "local" } } : undefined;
});

// Every ticket has an issue id; a missing one fails (a second publish could duplicate issues).
export const PublishIssues = observe({ watch: ["var:issues", "var:tickets"] }, (d) => {
  const issues = (parse(d.get("var:issues")) ?? {}) as Record<string, unknown>;
  const tickets = (parse(d.get("var:tickets")) ?? []) as Ticket[];
  const ok = tickets.length > 0 && tickets.every((t) => /^#?\d+$/.test(String(issues[String(t.number)] ?? "")));
  return ok ? { event: "published", assign: { publishedTo: "tracker" } } : "failed";
});
