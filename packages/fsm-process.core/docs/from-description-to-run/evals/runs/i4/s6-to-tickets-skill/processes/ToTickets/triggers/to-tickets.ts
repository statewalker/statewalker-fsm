// ToTickets triggers: one per leaf. Decisions read variables; agent states check their outputs
// (DraftSlices only for this round's stamp); forms map a decline to `cancelled`.
import { observe } from "@statewalker/fsm-process.core/triggers";

type Request = { status: string; answer?: { action: string; value?: Record<string, any>; reason?: string } };
type Ticket = { id: number; title: string; blockedBy?: number[] };

const NEED_SOURCE = "Give the plan, spec or conversation as text, or a reference to fetch.";
const NO_FEEDBACK = "The user asked for another breakdown without saying what to change.";
const LOCAL = "local";
const MAX_DRAFTS = 3;

const trimmed = (v: unknown) => (typeof v === "string" ? v.trim() : "");

export const AskSource = observe({ watch: ["form:source"] }, (d) => {
  const r = d.get("form:source") as Request | undefined;
  if (r?.status === "declined") return "cancelled";
  if (r?.status !== "answered") return undefined;
  const plan = trimmed(r.answer?.value?.plan);
  const reference = trimmed(r.answer?.value?.reference);
  if (!plan && !reference) return { event: "empty", facts: { reason: NEED_SOURCE } };
  return { event: "given", assign: { request: { plan, reference }, round: 1 } };
});

export const HasReference = observe({ watch: ["var:request"] }, (d) => {
  const request = d.get("var:request") as { reference?: string } | undefined;
  if (!request) return undefined;
  return request.reference
    ? { event: "fetch", assign: { intakeRoute: "fetch" } }
    : { event: "inline", assign: { intakeRoute: "inline" } };
});

export const FetchReference = observe({ watch: ["file:/reference.md", "var:referenceKind"] }, (d) =>
  d.get("file:/reference.md") && d.get("var:referenceKind") ? "fetched" : undefined,
);

export const Gathered = observe({ watch: ["state:visit"] }, () => "gathered");

export const RouteExplore = observe({ watch: ["state:visit", "var:repo"] }, (d) =>
  trimmed(d.get("var:repo"))
    ? { event: "explore", assign: { surveyRoute: "explore" } }
    : { event: "skip", assign: { surveyRoute: "skip" } },
);

export const ExploreCode = observe({ watch: ["file:/exploration.md", "var:prefactors"] }, (d) =>
  d.get("file:/exploration.md") && d.get("var:prefactors") !== undefined ? "explored" : undefined,
);

export const Surveyed = observe({ watch: ["state:visit"] }, () => "surveyed");

export const DraftSlices = observe(
  { watch: ["var:draftedRound", "var:round", "var:tickets", "file:/breakdown.md"] },
  (d) => {
    const round = d.get("var:round");
    const tickets = d.get("var:tickets") as Ticket[] | undefined;
    if (round === undefined || d.get("var:draftedRound") !== round) return undefined;
    return Array.isArray(tickets) && tickets.length && d.get("file:/breakdown.md") ? "drafted" : undefined;
  },
);

/** Why the edges admit no dependency order, or "" when they do. */
function edgeProblem(tickets: Ticket[]): string {
  const ids = new Set(tickets.map((t) => t.id));
  if (ids.size !== tickets.length) return "Two tickets share a number.";
  for (const t of tickets)
    for (const b of t.blockedBy ?? []) {
      if (b === t.id) return `Ticket ${t.id} blocks itself.`;
      if (!ids.has(b)) return `Ticket ${t.id} is blocked by ${b}, which is not a ticket of the breakdown.`;
    }
  const done = new Set<number>();
  let progress = true;
  while (progress) {
    progress = false;
    for (const t of tickets)
      if (!done.has(t.id) && (t.blockedBy ?? []).every((b) => done.has(b))) {
        done.add(t.id);
        progress = true;
      }
  }
  const stuck = tickets.filter((t) => !done.has(t.id)).map((t) => t.id);
  return stuck.length ? `The blocking edges form a cycle between tickets ${stuck.join(", ")}.` : "";
}

export const CheckEdges = observe({ watch: ["var:tickets", "var:round", "state:visit"] }, (d) => {
  const tickets = d.get("var:tickets") as Ticket[] | undefined;
  const round = (d.get("var:round") as number | undefined) ?? 1;
  if (!Array.isArray(tickets)) return undefined;
  const problem = edgeProblem(tickets);
  if (!problem) return { event: "sound", assign: { edges: { ok: true, problem, round } } };
  if ((d.get("state:visit") as number) >= MAX_DRAFTS)
    return { event: "failed", facts: { reason: problem }, assign: { edges: { ok: false, problem, round } } };
  return { event: "tangled", facts: { reason: problem }, assign: { edges: { ok: false, problem, round }, round: round + 1 } };
});

export const Quiz = observe({ watch: ["form:review", "var:round"] }, (d) => {
  const r = d.get("form:review") as Request | undefined;
  if (r?.status === "declined") return "cancelled";
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  const feedback = trimmed(v.feedback);
  if (v.decision === "approve") return { event: "approve", assign: { quiz: { decision: v.decision, feedback } } };
  const round = (d.get("var:round") as number | undefined) ?? 1;
  return {
    event: "revise",
    facts: { reason: feedback || NO_FEEDBACK },
    assign: { quiz: { decision: v.decision, feedback }, round: round + 1 },
  };
});

export const RoutePublish = observe({ watch: ["state:visit", "var:tracker"] }, (d) => {
  const tracker = trimmed(d.get("var:tracker"));
  return !tracker || tracker === LOCAL
    ? { event: "local", assign: { publishRoute: LOCAL } }
    : { event: "tracker", assign: { publishRoute: tracker } };
});

export const PublishLocal = observe({ watch: ["var:publishedFiles"] }, (d) =>
  (d.get("var:publishedFiles") as string[] | undefined)?.length ? "written" : undefined,
);

export const PublishTracker = observe({ watch: ["var:published"] }, (d) =>
  (d.get("var:published") as unknown[] | undefined)?.length ? "filed" : undefined,
);

export const Published = observe({ watch: ["state:visit"] }, () => "published");
