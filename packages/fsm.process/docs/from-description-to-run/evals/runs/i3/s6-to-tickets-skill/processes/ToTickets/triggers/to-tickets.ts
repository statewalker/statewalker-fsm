// ToTickets triggers: one per leaf. Every string literal returned is an event (P2); other strings are constants.
import { observe } from "@statewalker/fsm-process.core/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };
type Ticket = { n: number; title: string; slug: string; blockedBy: number[]; delivers?: string; criteria?: string[] };

const SETUP_MESSAGE =
  "No issue tracker or triage label vocabulary is configured. Run /setup-matt-pocock-skills, then start again.";
const PLAN_TOO_SHORT = "The answer is too short to break into tickets: paste the plan or spec, or give a spec path or issue reference.";
const NO_FEEDBACK = "The user asked for a revision without saying what to change.";
const MIN_PLAN = 20;
const MAX_EDGE_FIXES = 2; // the third invalid draft ends the run
const filled = (s: unknown) => typeof s === "string" && s.trim().length > 0;

export const CheckSetup = observe({ watch: ["state:visit", "var:tracker"] }, (d) =>
  filled(d.get("var:tracker")) ? "configured" : { event: "notConfigured", assign: { setupMessage: SETUP_MESSAGE } },
);

export const ContextRoute = observe({ watch: ["state:visit", "var:plan", "var:reference"] }, (d) =>
  filled(d.get("var:plan")) || filled(d.get("var:reference")) ? "given" : "missing",
);

export const AskPlan = observe({ watch: ["form:plan"] }, (d) => {
  const r = d.get("form:plan") as Request | undefined;
  if (r?.status === "declined") return "cancelled";
  if (r?.status !== "answered") return undefined;
  const text = String(r.answer?.value?.text ?? "").trim();
  if (text.length < MIN_PLAN) return { event: "unusable", facts: { reason: PLAN_TOO_SHORT } };
  return { event: "pasted", assign: { plan: text } };
});

export const Gather = observe({ watch: ["file:/context.md", "var:feature"] }, (d) =>
  d.get("file:/context.md") && filled(d.get("var:feature")) ? "gathered" : undefined,
);

export const ExploreRoute = observe({ watch: ["state:visit", "var:repo"] }, (d) =>
  filled(d.get("var:repo")) ? "explore" : "skip",
);

export const Explore = observe({ watch: ["file:/notes.md"] }, (d) => (d.get("file:/notes.md") ? "explored" : undefined));

export const Understood = observe({ watch: ["state:visit"] }, () => "understood");

// The agent stamps its draft with the round it answers; an older draft does not count.
export const Draft = observe({ watch: ["var:draftedRound", "var:round", "var:tickets", "file:/breakdown.md"] }, (d) => {
  const round = (d.get("var:round") as number | undefined) ?? 1;
  const tickets = d.get("var:tickets") as Ticket[] | undefined;
  return d.get("var:draftedRound") === round && Array.isArray(tickets) && tickets.length && d.get("file:/breakdown.md")
    ? "drafted"
    : undefined;
});

/** The first broken edge: an empty list, a gap in the numbering, or a blocker that is missing or not earlier. */
function edgeProblem(tickets: Ticket[] | undefined): string | undefined {
  if (!Array.isArray(tickets) || tickets.length === 0) return "The breakdown has no tickets.";
  const numbers = tickets.map((t) => t.n);
  for (const [i, t] of tickets.entries()) {
    if (t.n !== i + 1) return `Ticket numbers must run 1..${tickets.length} in order; found ${numbers.join(", ")}.`;
    for (const b of t.blockedBy ?? []) {
      if (!numbers.includes(b)) return `Ticket ${t.n} ("${t.title}") is blocked by ${b}, which does not exist.`;
      if (b >= t.n)
        return `Ticket ${t.n} ("${t.title}") is blocked by ${b}, which does not come earlier: blockers first, no cycles.`;
    }
  }
  return undefined;
}

export const CheckEdges = observe({ watch: ["state:visit", "var:tickets", "var:edgeFixes", "var:round"] }, (d) => {
  const problem = edgeProblem(d.get("var:tickets") as Ticket[] | undefined);
  if (!problem) return "valid";
  const fixes = (d.get("var:edgeFixes") as number | undefined) ?? 0;
  if (fixes >= MAX_EDGE_FIXES) return { event: "edgesBroken", facts: { reason: problem } };
  const round = (d.get("var:round") as number | undefined) ?? 1;
  return { event: "invalid", facts: { reason: problem }, assign: { edgeFixes: fixes + 1, round: round + 1 } };
});

export const Quiz = observe({ watch: ["form:breakdown", "var:round"] }, (d) => {
  const r = d.get("form:breakdown") as Request | undefined;
  if (r?.status === "declined") return "cancelled";
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "approve") return { event: "approved", assign: { approval: v } };
  const round = (d.get("var:round") as number | undefined) ?? 1;
  const feedback = filled(v.feedback) ? String(v.feedback) : NO_FEEDBACK;
  return { event: "revise", facts: { reason: feedback }, assign: { approval: v, feedback, round: round + 1, edgeFixes: 0 } };
});

const LOCAL = "local";
export const PublishRoute = observe({ watch: ["state:visit", "var:tracker"] }, (d) =>
  String(d.get("var:tracker") ?? "").toLowerCase() === LOCAL ? "local" : "remote",
);

export const WriteFiles = observe({ watch: ["var:issueFiles"] }, (d) =>
  Array.isArray(d.get("var:issueFiles")) ? "written" : undefined,
);

export const FileIssues = observe({ watch: ["file:/published.md", "var:issueIds"] }, (d) =>
  d.get("file:/published.md") && d.get("var:issueIds") ? "filed" : undefined,
);

export const Published = observe({ watch: ["state:visit"] }, () => "published");
