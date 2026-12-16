// Triggers of ToTickets. Helpers sit above the first export so their strings are not read as events (P2).
import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };
type Ticket = { n: number; title: string; slug: string; kind: string; blockedBy: number[]; delivers: string; criteria: string[] };

const KINDS = ["slice", "prefactor", "expand", "migrate", "contract", "integrate"];
const LOCAL = "local";
const TRACKER = "tracker";
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const MAX_TRIES = 3;
const NOTE_SETUP = "An issue tracker needs its location: give the tracker location, or choose local files.";
const NOTE_QUIZ = "Say what to change: which tickets to merge or split, or which blocking edges are wrong.";
const EMPTY = "";
const DECLINED = "declined";

function parseTickets(text: string | undefined): { tickets?: Ticket[]; error?: string } {
  if (!text) return { error: "breakdown.json is missing" };
  try {
    const t = JSON.parse(text)?.tickets;
    return Array.isArray(t) && t.length ? { tickets: t } : { error: "breakdown.json has no tickets array" };
  } catch {
    return { error: "breakdown.json is not valid JSON" };
  }
}

// Every rule of Draft's outcome; returns the broken ones.
function breakdownErrors(text: string | undefined): string[] {
  const { tickets, error } = parseTickets(text);
  if (!tickets) return [String(error)];
  const errors: string[] = [];
  tickets.forEach((t, i) => {
    const n = i + 1;
    if (t.n !== n) errors.push(`ticket ${i + 1} is numbered ${t.n}; number tickets 1..N in order`);
    if (!t.title) errors.push(`ticket ${n} has no title`);
    if (!t.slug || !SLUG.test(t.slug)) errors.push(`ticket ${n} has no kebab-case slug`);
    if (!KINDS.includes(t.kind)) errors.push(`ticket ${n} has kind ${JSON.stringify(t.kind)}, not one of ${KINDS.join(", ")}`);
    if (!t.delivers) errors.push(`ticket ${n} does not say what it delivers`);
    if (!Array.isArray(t.criteria) || !t.criteria.length) errors.push(`ticket ${n} has no acceptance criteria`);
    if (!Array.isArray(t.blockedBy)) errors.push(`ticket ${n} has no blockedBy list`);
    for (const b of t.blockedBy ?? []) if (!(b >= 1 && b < n)) errors.push(`ticket ${n} is blocked by ${b}: blockers must come first (a lower number)`);
  });
  const firstOther = tickets.findIndex((t) => t.kind !== "prefactor");
  tickets.forEach((t, i) => { if (t.kind === "prefactor" && firstOther >= 0 && i > firstOther) errors.push(`prefactor ticket ${i + 1} comes after ticket ${firstOther + 1}: prefactoring goes first`); });
  const of = (k: string) => tickets.filter((t) => t.kind === k).map((t) => t.n);
  const expands = of("expand"), migrates = of("migrate");
  for (const t of tickets) {
    if (t.kind === "migrate" && !(t.blockedBy ?? []).some((b) => expands.includes(b))) errors.push(`migrate ticket ${t.n} is not blocked by an expand ticket`);
    if (t.kind === "contract" || t.kind === "integrate")
      for (const m of migrates) if (!(t.blockedBy ?? []).includes(m)) errors.push(`${t.kind} ticket ${t.n} is not blocked by migrate ticket ${m}`);
  }
  return errors;
}

function issueErrors(text: string | undefined, issues: Record<string, number> | undefined): string[] {
  const { tickets, error } = parseTickets(text);
  if (!tickets) return [String(error)];
  if (!issues || typeof issues !== "object") return ["issues is not an object"];
  const errors: string[] = [];
  for (const t of tickets) {
    const id = Number(issues[String(t.n)]);
    if (!Number.isInteger(id)) { errors.push(`ticket ${t.n} has no issue number`); continue; }
    for (const b of t.blockedBy ?? []) if (!(Number(issues[String(b)]) < id)) errors.push(`ticket ${t.n}'s blocker ${b} was not created first`);
  }
  return errors;
}

function sections(text: string | undefined, heads: string[]): boolean {
  return !!text && heads.every((h) => new RegExp(`^${h}\\s*$`, "m").test(text));
}

export const CheckSetup = observe({ watch: ["state:visit", "var:tracker", "var:trackerPath"] }, (d) => {
  const tracker = d.get("var:tracker");
  const ok = tracker === LOCAL || (tracker === TRACKER && !!d.get("var:trackerPath"));
  return ok ? { event: "configured", assign: { setupRoute: "configured" } } : { event: "missing", assign: { setupRoute: "missing" } };
});

export const AskSetup = observe({ watch: ["form:setup"] }, (d) => {
  const r = d.get("form:setup") as Request | undefined;
  if (r?.status === "declined") return "notConfigured";
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.tracker === TRACKER && !v.trackerPath) return { event: "unusable", assign: { setupNote: NOTE_SETUP } };
  const assign: Record<string, unknown> = { tracker: v.tracker, setupNote: EMPTY };
  if (v.trackerPath) assign.trackerPath = v.trackerPath;
  if (v.readyLabel) assign.readyLabel = v.readyLabel;
  return { event: "configured", assign };
});

export const Gather = observe({ watch: ["file:/gathered.md", "var:feature"] }, (d) => {
  const text = d.get("file:/gathered.md") as string | undefined;
  const feature = d.get("var:feature");
  if (text === undefined || feature === undefined) return undefined;
  const ok = sections(text, ["## Goal", "## Requirements"]) && typeof feature === "string" && SLUG.test(feature);
  return ok ? { event: "gathered", assign: { round: 1, tries: 0 } } : "failed";
});

export const ExploreOrSkip = observe({ watch: ["state:visit", "var:repo"] }, (d) =>
  d.get("var:repo") ? { event: "explore", assign: { exploreRoute: "explore" } } : { event: "skip", assign: { exploreRoute: "skip" } },
);

export const Explore = observe({ watch: ["file:/exploration.md"] }, (d) => {
  const text = d.get("file:/exploration.md") as string | undefined;
  if (text === undefined) return undefined;
  return sections(text, ["## Glossary", "## ADRs", "## Prefactoring"]) ? "explored" : "failed";
});

export const Draft = observe({ watch: ["var:draftedRound", "var:round", "var:tries", "file:/breakdown.json"] }, (d) => {
  const round = (d.get("var:round") as number | undefined) ?? 1;
  if (Number(d.get("var:draftedRound")) !== round) return undefined;
  const errors = breakdownErrors(d.get("file:/breakdown.json") as string | undefined);
  if (!errors.length) return "drafted";
  const tries = ((d.get("var:tries") as number | undefined) ?? 0) + 1;
  const reason = errors.join("; ");
  if (tries >= MAX_TRIES) return { event: "failed", facts: { reason }, assign: { tries } };
  return { event: "invalid", facts: { reason }, assign: { tries, round: round + 1 } };
});

export const Quiz = observe({ watch: ["form:quiz", "var:round"] }, (d) => {
  const r = d.get("form:quiz") as Request | undefined;
  if (r?.status === "declined") return { event: "cancelled", assign: { review: { decision: DECLINED, reason: r.answer?.reason ?? EMPTY } } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "approve") return { event: "approve", assign: { review: v, quizNote: EMPTY } };
  if (!v.feedback) return { event: "unusable", assign: { review: v, quizNote: NOTE_QUIZ } };
  const round = (d.get("var:round") as number | undefined) ?? 1;
  return { event: "revise", facts: { reason: v.feedback }, assign: { review: v, quizNote: EMPTY, round: round + 1, tries: 0 } };
});

export const PickTracker = observe({ watch: ["state:visit", "var:tracker"] }, (d) =>
  d.get("var:tracker") === TRACKER ? { event: "tracker", assign: { publishRoute: "tracker" } } : { event: "local", assign: { publishRoute: "local" } },
);

export const PublishLocal = observe({ watch: ["var:published"] }, (d) => {
  const p = d.get("var:published") as string[] | undefined;
  return Array.isArray(p) && p.length ? "published" : undefined;
});

export const PublishTracker = observe({ watch: ["var:issues", "file:/breakdown.json", "file:/published.md"] }, (d) => {
  const issues = d.get("var:issues") as Record<string, number> | undefined;
  if (issues === undefined || d.get("file:/published.md") === undefined) return undefined;
  const errors = issueErrors(d.get("file:/breakdown.json") as string | undefined, issues);
  return errors.length ? { event: "failed", facts: { reason: errors.join("; ") } } : "published";
});
