import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };
type Ticket = {
  number: number;
  title: string;
  kind: string;
  blockedBy: number[];
  delivers: string;
  criteria: string[];
};

const KINDS = ["prefactor", "slice", "expand", "migrate", "contract", "integrate"];
const FIRST_KINDS = ["prefactor", "expand"];
const MAX_TRIES = 3;
const LOCAL = "local";

const parse = (v: unknown) =>
  typeof v === "string" && /^[[{]/.test(v.trim()) ? JSON.parse(v) : v;
const plain = (s: string) => s.replace(/[*_`#]/g, "").replace(/\s+/g, " ").trim().toLowerCase();
const toNumber = (v: unknown) => Number(String(v).replace(/["'#\s]/g, ""));

// Normalises the agent's tickets; returns undefined when they are not a list.
function normalise(raw: unknown): Ticket[] | undefined {
  let list: unknown;
  try {
    list = parse(raw);
  } catch {
    return undefined;
  }
  if (!Array.isArray(list)) return undefined;
  return list.map((t: any) => ({
    number: toNumber(t?.number),
    title: String(t?.title ?? "").trim(),
    kind: String(t?.kind ?? "").trim().toLowerCase(),
    blockedBy: (Array.isArray(parse(t?.blockedBy)) ? parse(t?.blockedBy) : []).map(toNumber),
    delivers: String(t?.delivers ?? "").trim(),
    criteria: (Array.isArray(parse(t?.criteria)) ? parse(t?.criteria) : [])
      .map((c: unknown) => String(c).trim())
      .filter((c: string) => c.length > 0),
  }));
}

// The breakdown's rules: numbers, required parts, dependency order, prefactor first, expand-contract.
function problems(tickets: Ticket[] | undefined, slug: unknown, breakdown: string): string[] {
  if (!tickets || tickets.length === 0) return ["tickets is not a non-empty JSON array"];
  const out: string[] = [];
  const lines = breakdown.split("\n").map(plain);
  tickets.forEach((t, i) => {
    const n = i + 1;
    if (t.number !== n) out.push(`ticket at position ${n} is numbered ${t.number}, expected ${n}`);
    if (!t.title) out.push(`ticket ${n} has no title`);
    if (!KINDS.includes(t.kind)) out.push(`ticket ${n} has kind "${t.kind}", not one of ${KINDS.join(", ")}`);
    if (!t.delivers) out.push(`ticket ${n} does not say what it delivers`);
    if (t.criteria.length === 0) out.push(`ticket ${n} has no acceptance criterion`);
    for (const b of t.blockedBy)
      if (!(b >= 1 && b < n))
        out.push(`ticket ${n} is blocked by ${b}, which is not an earlier ticket (blockers first, no cycles)`);
    if (t.title && !lines.some((l) => l.startsWith(`${n}. `) && l.includes(plain(t.title))))
      out.push(`breakdown.md has no line "## ${n}. ${t.title}"`);
  });
  const lastFirst = Math.max(0, ...tickets.filter((t) => FIRST_KINDS.includes(t.kind)).map((t) => t.number));
  const firstOther = Math.min(
    Infinity,
    ...tickets.filter((t) => !FIRST_KINDS.includes(t.kind)).map((t) => t.number),
  );
  if (lastFirst > firstOther) out.push(`prefactor/expand ticket ${lastFirst} comes after ticket ${firstOther}`);
  const expands = tickets.filter((t) => t.kind === "expand").map((t) => t.number);
  const migrates = tickets.filter((t) => t.kind === "migrate").map((t) => t.number);
  for (const t of tickets) {
    if (t.kind === "migrate" && !t.blockedBy.some((b) => expands.includes(b)))
      out.push(`migrate ticket ${t.number} is not blocked by an expand ticket`);
    if ((t.kind === "contract" || t.kind === "integrate") && migrates.some((m) => !t.blockedBy.includes(m)))
      out.push(`${t.kind} ticket ${t.number} is not blocked by every migrate ticket (${migrates.join(", ")})`);
  }
  if (typeof slug !== "string" || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug.trim()))
    out.push(`featureSlug "${String(slug)}" is not kebab-case`);
  return out;
}

export const CheckTracker = observe({ watch: ["var:tracker"] }, (d) => {
  const t = d.get("var:tracker");
  return typeof t === "string" && t.trim() ? "given" : "missing";
});

export const AskTracker = observe({ watch: ["form:tracker"] }, (d) => {
  const r = d.get("form:tracker") as Request | undefined;
  if (r?.status === "declined") return { event: "unconfigured", assign: { status: "unconfigured" } };
  if (r?.status !== "answered") return undefined;
  const t = String(r.answer?.value?.tracker ?? "").trim();
  if (!t) return { event: "unusable", assign: { trackerNote: "The answer was blank: name local or the tracker's location." } };
  return { event: "given", assign: { tracker: t, trackerNote: "" } };
});

export const Gather = observe({ watch: ["file:/context.md"] }, (d) =>
  d.get("file:/context.md") ? "gathered" : undefined,
);

export const Explored = observe({ watch: ["var:alreadyExplored"] }, (d) =>
  d.get("var:alreadyExplored") === true ? "skip" : "explore",
);

export const Explore = observe({ watch: ["file:/exploration.md"] }, (d) => {
  const text = (d.get("file:/exploration.md") as string | undefined) ?? "";
  return text.trim() ? "explored" : undefined;
});

export const Draft = observe(
  { watch: ["var:tickets", "var:featureSlug", "file:/breakdown.md", "var:tries"] },
  (d) => {
    const raw = d.get("var:tickets");
    const breakdown = (d.get("file:/breakdown.md") as string | undefined) ?? "";
    if (raw === undefined || !breakdown) return undefined;
    const tickets = normalise(raw);
    const found = problems(tickets, d.get("var:featureSlug"), breakdown);
    if (found.length === 0)
      return {
        event: "drafted",
        assign: { ticketList: tickets, slug: String(d.get("var:featureSlug")).trim(), tries: 0 },
      };
    const tries = ((d.get("var:tries") as number | undefined) ?? 0) + 1;
    const reason = `Check: ${found.join("; ")}.`;
    if (tries >= MAX_TRIES) return { event: "checkFailed", assign: { tries, draftProblems: found } };
    return { event: "redraft", facts: { reason }, assign: { tries } };
  },
);

export const Quiz = observe({ watch: ["form:breakdown"] }, (d) => {
  const r = d.get("form:breakdown") as Request | undefined;
  if (r?.status === "declined") return { event: "cancelled", assign: { status: "cancelled" } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "approve") return { event: "approved", assign: { feedback: "", quizNote: "" } };
  const changes = String(v.changes ?? "").trim();
  const parts: string[] = [];
  if (v.granularity === "tooCoarse") parts.push("The tickets are too coarse: split them further.");
  if (v.granularity === "tooFine") parts.push("The tickets are too fine: merge some.");
  if (v.edgesCorrect === false) parts.push("Some blocking edges are wrong.");
  if (changes) parts.push(changes);
  if (parts.length === 0)
    return {
      event: "unclear",
      assign: { quizNote: "You asked for changes without naming any: say which tickets to merge, split or re-link." },
    };
  const feedback = parts.join(" ");
  return { event: "revise", facts: { reason: `The user asked: ${feedback}` }, assign: { feedback, quizNote: "", tries: 0 } };
});

export const TrackerKind = observe({ watch: ["var:tracker"] }, (d) =>
  String(d.get("var:tracker") ?? "").trim() === LOCAL ? "local" : "issues",
);

export const WriteLocal = observe({ watch: ["var:written"] }, (d) => {
  const w = d.get("var:written") as string[] | undefined;
  return Array.isArray(w) && w.length > 0 ? "published" : undefined;
});

export const PublishIssues = observe(
  { watch: ["var:published", "var:edges", "file:/publish.md", "var:ticketList"] },
  (d) => {
    const raw = d.get("var:published");
    const edgesRaw = d.get("var:edges");
    if (raw === undefined || edgesRaw === undefined || !d.get("file:/publish.md")) return undefined;
    const tickets = (d.get("var:ticketList") as Ticket[] | undefined) ?? [];
    let list: any[] = [];
    try {
      const p = parse(raw);
      list = Array.isArray(p) ? p : [];
    } catch {
      list = [];
    }
    const rows = list.map((x) => ({ ticket: toNumber(x?.ticket), issue: toNumber(x?.issue) }));
    const posted = rows.filter((x) => x.issue > 0).map((x) => `#${x.issue}`);
    const edges = String(edgesRaw).replace(/["'\s]/g, "").toLowerCase();
    const inOrder = rows.every(
      (x, i) => x.ticket === i + 1 && x.issue > 0 && (i === 0 || x.issue > rows[i - 1].issue),
    );
    if (rows.length === tickets.length && inOrder && (edges === "native" || edges === "text"))
      return { event: "published", assign: { posted, edgeKind: edges } };
    return { event: "checkFailed", assign: { posted } };
  },
);
