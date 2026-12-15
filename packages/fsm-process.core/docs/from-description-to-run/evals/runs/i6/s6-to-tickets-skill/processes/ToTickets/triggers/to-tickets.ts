// ToTickets's triggers: one per leaf.
import { observe } from "@statewalker/fsm-process.core/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };
type Ticket = { n: number; title: string; kind?: string; blockedBy?: number[] };

const FROM_PARAMETERS = "parameters";
const FROM_FORM = "asked";
const ROUTE_LOCAL = "files";
const ROUTE_TRACKER = "tracker";
const LOCAL = "local";
const MAX_TRIES = 3;

// What is wrong with the blocking edges, one line per problem (empty when they are consistent).
function edgeProblems(tickets: Ticket[]): string[] {
  const problems: string[] = [];
  const nums = new Set(tickets.map((t) => t.n));
  tickets.forEach((t, i) => {
    if (t.n !== i + 1) problems.push(`ticket ${t.n} is listed at position ${i + 1}; number them from 1 in order`);
    for (const b of t.blockedBy ?? []) {
      if (!nums.has(b)) problems.push(`ticket ${t.n} is blocked by ${b}, which does not exist`);
      else if (b >= t.n) problems.push(`ticket ${t.n} is blocked by ${b}, which comes later: blockers must come first`);
    }
  });
  const firstWork = tickets.findIndex((t) => t.kind !== "prefactor");
  tickets.forEach((t, i) => {
    if (t.kind === "prefactor" && firstWork >= 0 && i > firstWork)
      problems.push(`prefactoring ticket ${t.n} comes after other work; prefactoring goes first`);
  });
  const expand = tickets.filter((t) => t.kind === "expand").map((t) => t.n);
  const migrate = tickets.filter((t) => t.kind === "migrate").map((t) => t.n);
  for (const t of tickets) {
    if (t.kind === "migrate" && expand.length && !expand.some((e) => t.blockedBy?.includes(e)))
      problems.push(`migrate batch ${t.n} is not blocked by the expand`);
    if ((t.kind === "contract" || t.kind === "integrate") && migrate.some((m) => !t.blockedBy?.includes(m)))
      problems.push(`${t.kind} ticket ${t.n} is not blocked by every migrate batch`);
  }
  return problems;
}

export const Configure = observe({ watch: ["state:visit", "var:tracker", "var:trackerLocation"], }, (d) => {
  const tracker = d.get("var:tracker") as string | undefined;
  const location = d.get("var:trackerLocation") as string | undefined;
  const usable = tracker === LOCAL || (!!tracker && !!location);
  return usable ? { event: "configured", assign: { trackerSource: FROM_PARAMETERS } } : "missing";
});

export const AskTracker = observe({ watch: ["form:tracker"] }, (d) => {
  const r = d.get("form:tracker") as Request | undefined;
  if (r?.status === "declined") return "notConfigured";
  if (r?.status !== "answered") return undefined;
  const v = r.answer?.value ?? {};
  if (v.tracker !== LOCAL && !v.trackerLocation)
    return { event: "unusable", facts: { reason: `The tracker ${v.tracker} was given without its location.` } };
  return {
    event: "given",
    assign: { tracker: v.tracker, trackerLocation: v.trackerLocation, readyLabel: v.readyLabel, trackerSource: FROM_FORM },
  };
});

export const Gather = observe({ watch: ["file:/context.md", "var:featureSlug"] }, (d) =>
  d.get("file:/context.md") && d.get("var:featureSlug") ? "gathered" : undefined,
);

export const Scope = observe({ watch: ["state:visit", "var:repo"] }, (d) =>
  d.get("var:repo") ? { event: "explore", assign: { round: 1, tries: 0 } } : { event: "skip", assign: { round: 1, tries: 0 } },
);

export const Explore = observe({ watch: ["file:/exploration.md"] }, (d) =>
  d.get("file:/exploration.md") ? "explored" : undefined,
);

export const Draft = observe({ watch: ["var:draftedRound", "var:round", "var:tickets"] }, (d) => {
  const round = d.get("var:round") as number;
  const drafted = Number(d.get("var:draftedRound"));
  return drafted === round && Array.isArray(d.get("var:tickets")) ? "drafted" : undefined;
});

export const CheckEdges = observe({ watch: ["state:visit", "var:tickets", "var:round", "var:tries"] }, (d) => {
  const tickets = (d.get("var:tickets") as Ticket[] | undefined) ?? [];
  const problems = tickets.length ? edgeProblems(tickets) : ["the breakdown holds no tickets"];
  if (!problems.length) return "ordered";
  const tries = ((d.get("var:tries") as number | undefined) ?? 0) + 1;
  const reason = `Blocking edges: ${problems.join("; ")}.`;
  if (tries >= MAX_TRIES) return { event: "failed", assign: { tries, edgeProblem: reason } };
  const round = ((d.get("var:round") as number | undefined) ?? 1) + 1;
  return { event: "tangled", facts: { reason }, assign: { tries, round, edgeProblem: reason } };
});

export const Quiz = observe({ watch: ["form:breakdown", "var:round"] }, (d) => {
  const r = d.get("form:breakdown") as Request | undefined;
  if (r?.status === "declined") return "cancelled";
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "approve") return { event: "approve", assign: { review: v } };
  const reason = v.feedback || "The user asked for changes without saying which: ask nothing, redraw more carefully.";
  const round = ((d.get("var:round") as number | undefined) ?? 1) + 1;
  return { event: "revise", facts: { reason }, assign: { review: v, round, tries: 0 } };
});

export const PublishRoute = observe({ watch: ["state:visit", "var:tracker"] }, (d) =>
  d.get("var:tracker") === LOCAL
    ? { event: "local", assign: { publishRoute: ROUTE_LOCAL } }
    : { event: "remote", assign: { publishRoute: ROUTE_TRACKER } },
);

export const PublishLocal = observe({ watch: ["var:published"] }, (d) =>
  ((d.get("var:published") as string[] | undefined) ?? []).length ? "published" : undefined,
);

export const PublishTracker = observe({ watch: ["var:issueIds"] }, (d) => {
  const ids = d.get("var:issueIds") as Record<string, unknown> | undefined;
  return ids && Object.keys(ids).length ? "published" : undefined;
});
