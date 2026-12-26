// ToTickets' triggers: one per leaf, named as the state.
import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { value?: any; reason?: string } };
type Ticket = {
  n: number; title: string; slug: string; kind: string; layers: string[]; blockedBy: number[];
  delivers: string; criteria: string[]; snippet?: string;
};

const SUPPORTED = ["local", "github"];
const KINDS = ["prefactor", "slice", "expand", "migrate", "integrate", "contract"];
const EDGES = ["native", "text"];
const TODO = "Run /setup-matt-pocock-skills to configure the issue tracker and the triage labels, then start again.";
const KEBAB = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const parse = (v: unknown) => (typeof v === "string" && "[{".includes(v.trim().charAt(0)) ? JSON.parse(v) : v);
const str = (v: unknown) => String(v ?? "").trim();
const isIssueRef = (r: string) => /^#?\d+$/.test(r) || /\/issues\/\d+\/?$/.test(r);
const issueNumber = (r: string) => (/(\d+)\/?$/.exec(r)?.[1] ?? "");

// One bound for the agent checks that send back (Gather, Explore, Draft): a counter per state, reset on success,
// checkFailed on the third failure. Returns a result object; event names are written out at each call site (P2).
function bounded(problems: string[], tries: number, counter: string) {
  if (!problems.length) return { ok: true as const, assign: { [counter]: 0 } };
  const n = tries + 1;
  return { ok: false as const, last: n >= 3, reason: `Check: ${problems.join("; ")}.`, assign: { [counter]: n } };
}

export const Setup = observe({ watch: ["var:tracker", "var:trackerRepo"] }, (d) => {
  const tracker = str(d.get("var:tracker")).toLowerCase();
  if (!tracker || (tracker === "github" && !str(d.get("var:trackerRepo"))))
    return { event: "unconfigured", assign: { status: "unconfigured", todo: TODO, route: "unconfigured" } };
  if (!SUPPORTED.includes(tracker)) return { event: "unsupported", assign: { status: "unsupported", route: "unsupported" } };
  return { event: "configured", assign: { route: tracker } };
});

export const Gather = observe({ watch: ["file:/context.md", "var:sourceIssue", "var:reference", "var:gatherTries"] }, (d) => {
  const text = String(d.get("file:/context.md") ?? "");
  const ref = str(d.get("var:reference"));
  const issue = String(d.get("var:sourceIssue") ?? "").replace(/["'#\s]/g, "");
  const problems: string[] = [];
  if (!/^## Request$/m.test(text)) problems.push("context.md has no heading ## Request");
  if (!/^## Reference$/m.test(text)) problems.push("context.md has no heading ## Reference");
  const wanted = ref && isIssueRef(ref) ? issueNumber(ref) : "";
  if (issue !== wanted) problems.push(`sourceIssue must be ${wanted ? `the bare number ${wanted}` : "an empty string (the reference is no issue)"}, not "${issue}"`);
  if (wanted && !/^## Comments$/m.test(text)) problems.push("context.md has no heading ## Comments for the issue's comments");
  const r = bounded(problems, Number(d.get("var:gatherTries") ?? 0), "gatherTries");
  if (r.ok) return { event: "gathered", assign: { ...r.assign, parentIssue: issue } };
  return r.last ? { event: "checkFailed", facts: { reason: r.reason }, assign: { ...r.assign, status: "contextIncomplete" } }
    : { event: "revise", facts: { reason: r.reason }, assign: r.assign };
});

export const Explored = observe({ watch: ["var:alreadyExplored"] }, (d) =>
  d.get("var:alreadyExplored") === true ? { event: "skip", assign: { route: "skip" } } : { event: "explore", assign: { route: "explore" } });

export const Explore = observe({ watch: ["file:/exploration.md", "var:exploreTries"] }, (d) => {
  const text = String(d.get("file:/exploration.md") ?? "");
  const problems = ["Glossary", "ADRs", "Prefactoring"].filter((h) => !new RegExp(`^## ${h}$`, "m").test(text)).map((h) => `exploration.md has no heading ## ${h}`);
  const r = bounded(problems, Number(d.get("var:exploreTries") ?? 0), "exploreTries");
  if (r.ok) return { event: "explored", assign: r.assign };
  return r.last ? { event: "checkFailed", facts: { reason: r.reason }, assign: { ...r.assign, status: "explorationIncomplete" } }
    : { event: "revise", facts: { reason: r.reason }, assign: r.assign };
});

// The rules of a breakdown: problems as an array (never strings P2 would read as events).
function ticketProblems(raw: unknown): { list: Ticket[]; problems: string[] } {
  let value: unknown;
  try { value = parse(raw); } catch { return { list: [], problems: ["tickets is not valid JSON"] }; }
  if (!Array.isArray(value) || !value.length) return { list: [], problems: ["tickets must be a non-empty JSON array"] };
  const problems: string[] = [];
  const list: Ticket[] = value.map((t: any) => ({
    n: Number(t?.n), title: str(t?.title), slug: str(t?.slug), kind: str(t?.kind).toLowerCase(),
    layers: Array.isArray(t?.layers) ? t.layers.map((l: unknown) => str(l).toLowerCase()) : [],
    blockedBy: Array.isArray(t?.blockedBy) ? t.blockedBy.map(Number) : [],
    delivers: str(t?.delivers), criteria: Array.isArray(t?.criteria) ? t.criteria.map(str).filter(Boolean) : [],
    ...(str(t?.snippet) ? { snippet: String(t.snippet) } : {}),
  }));
  list.forEach((t, i) => {
    const id = `ticket ${i + 1}`;
    if (t.n !== i + 1) problems.push(`${id} has n ${t.n}: number the tickets 1, 2, 3… in order`);
    if (!t.title) problems.push(`${id} has no title`);
    if (!KEBAB.test(t.slug)) problems.push(`${id}'s slug "${t.slug}" is not kebab-case`);
    if (!KINDS.includes(t.kind)) problems.push(`${id}'s kind "${t.kind}" is none of ${KINDS.join(", ")}`);
    if (!t.delivers) problems.push(`${id} does not say what it delivers`);
    if (!t.criteria.length) problems.push(`${id} has no acceptance criterion`);
    for (const b of t.blockedBy) if (!(b >= 1 && b < i + 1)) problems.push(`${id} is blocked by ${b}, which is not an earlier ticket (blockers first)`);
    if (t.kind === "slice" && (t.layers.length < 2 || !t.layers.includes("tests")))
      problems.push(`${id} is a slice through ${t.layers.join(", ") || "no layer"}: a slice cuts through every layer, tests included`);
  });
  const firstOther = list.findIndex((t) => t.kind !== "prefactor");
  list.forEach((t, i) => { if (t.kind === "prefactor" && firstOther >= 0 && i > firstOther) problems.push(`ticket ${i + 1} is prefactoring after ticket ${firstOther + 1}: prefactoring comes first`); });
  const of = (k: string) => list.filter((t) => t.kind === k);
  const migrates = of("migrate"), expands = of("expand"), contracts = of("contract"), integrates = of("integrate");
  if (migrates.length || expands.length || contracts.length) {
    if (!expands.length) problems.push("a wide refactor has no expand ticket");
    for (const m of migrates) if (!m.blockedBy.some((b) => expands.some((e) => e.n === b))) problems.push(`ticket ${m.n} (migrate) is not blocked by the expand ticket`);
    if (!contracts.length) problems.push("a wide refactor has no contract ticket");
    const gate = integrates.length ? integrates : migrates;
    for (const c of contracts) for (const g of gate) if (!c.blockedBy.includes(g.n))
      problems.push(`ticket ${c.n} (contract) is not blocked by ticket ${g.n} (${g.kind}): the contract waits for every ${integrates.length ? "integrate" : "migrate"} ticket`);
    for (const t of integrates) for (const m of migrates) if (!t.blockedBy.includes(m.n)) problems.push(`ticket ${t.n} (integrate) is not blocked by ticket ${m.n} (migrate)`);
  }
  return { list, problems };
}

export const Draft = observe({ watch: ["var:tickets", "var:featureSlug", "var:feedback", "var:shownTickets", "var:draftTries"] }, (d) => {
  const { list, problems } = ticketProblems(d.get("var:tickets"));
  const slug = str(d.get("var:featureSlug")).replace(/["']/g, "");
  if (!KEBAB.test(slug)) problems.push(`featureSlug "${slug}" is not kebab-case`);
  if (str(d.get("var:feedback")) && JSON.stringify(list) === d.get("var:shownTickets")) problems.push("the tickets are the ones the user asked to change: apply the feedback");
  const r = bounded(problems, Number(d.get("var:draftTries") ?? 0), "draftTries");
  if (r.ok) return { event: "drafted", assign: { ...r.assign, ticketList: list, featureName: slug } };
  return r.last ? { event: "checkFailed", facts: { reason: r.reason }, assign: { ...r.assign, status: "draftInvalid" } }
    : { event: "revise", facts: { reason: r.reason }, assign: r.assign };
});

export const Quiz = observe({ watch: ["form:breakdown", "var:ticketList"] }, (d) => {
  const r = d.get("form:breakdown") as Request | undefined;
  if (r?.status === "declined") return { event: "cancelled", assign: { status: "cancelled" } };
  if (r?.status !== "answered") return undefined;
  const v = r.answer?.value ?? {};
  if (v.decision === "approve") return { event: "approved", assign: { feedback: "", note: "" } };
  const feedback = str(v.feedback);
  if (!feedback) return { event: "unusable", assign: { note: "Say what to change: the granularity, a blocking edge, or tickets to merge or split." } };
  return { event: "changesAsked", facts: { reason: feedback }, assign: { feedback, note: "", shownTickets: JSON.stringify(d.get("var:ticketList")) } };
});

export const Mode = observe({ watch: ["var:tracker"] }, (d) =>
  str(d.get("var:tracker")).toLowerCase() === "github" ? { event: "github", assign: { route: "github" } } : { event: "local", assign: { route: "local" } });

export const PublishLocal = observe({ watch: ["var:written", "var:ticketList"] }, (d) => {
  const written = d.get("var:written") as string[] | undefined;
  const list = (d.get("var:ticketList") as Ticket[] | undefined) ?? [];
  return Array.isArray(written) && list.length && written.length === list.length ? "published" : undefined;
});

// The record of an effect: checked, sent back once to re-read the tracker, then checkFailed naming what it holds.
export const PublishIssues = observe(
  { watch: ["var:issues", "var:edges", "var:parent", "file:/published.md", "var:ticketList", "var:parentIssue", "var:publishTries"] },
  (d) => {
    const list = (d.get("var:ticketList") as Ticket[] | undefined) ?? [];
    const problems: string[] = [];
    let issues: { ticket: number; number: number }[] = [];
    try {
      const v = parse(d.get("var:issues"));
      issues = Array.isArray(v) ? v.map((x: any) => ({ ticket: Number(x?.ticket), number: Number(String(x?.number ?? "").replace(/[#"'\s]/g, "")) })) : [];
      if (!Array.isArray(v)) problems.push("issues must be a JSON array of { ticket, number }");
    } catch { problems.push("issues is not valid JSON"); }
    const posted = issues.filter((i) => i.number > 0).map((i) => `#${i.number}`);
    let last = 0;
    for (const t of list) {
      const hit = issues.filter((i) => i.ticket === t.n);
      if (hit.length !== 1 || !(hit[0].number > 0)) { problems.push(`ticket ${t.n} ("${t.title}") has ${hit.length ? "no valid issue number" : "no issue"} in the record`); continue; }
      if (hit[0].number <= last) problems.push(`ticket ${t.n}'s issue #${hit[0].number} is not after its predecessor's: publish blockers first`);
      last = hit[0].number;
    }
    if (issues.length !== list.length) problems.push(`the record has ${issues.length} entries for ${list.length} tickets`);
    const edges = str(d.get("var:edges")).replace(/["']/g, "").toLowerCase();
    if (!EDGES.includes(edges)) problems.push(`edges must be native or text, not "${edges}"`);
    const parent = String(d.get("var:parent") ?? "").replace(/["'#\s]/g, "");
    const source = String(d.get("var:parentIssue") ?? "");
    if (parent !== source) problems.push(`parent must be ${source ? source : "an empty string"}, not "${parent}"`);
    if (!str(d.get("file:/published.md"))) problems.push("published.md is empty");
    if (!problems.length) return { event: "published", assign: { publishTries: 0, posted } };
    const n = Number(d.get("var:publishTries") ?? 0) + 1;
    const reason = `Check: ${problems.join("; ")}. Re-read the tracker and fix the record only; create no issue again.`;
    return n >= 2 ? { event: "checkFailed", facts: { reason, posted }, assign: { publishTries: n, posted, status: "publishIncomplete" } }
      : { event: "recheck", facts: { reason }, assign: { publishTries: n } };
  },
);
