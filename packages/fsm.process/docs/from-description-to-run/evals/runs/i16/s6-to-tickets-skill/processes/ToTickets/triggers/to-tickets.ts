// ToTickets' triggers: one per leaf, named as the state. Only `observe` comes from the engine.
import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { value?: any; reason?: string } };
type Ticket = { n: number; title: string; kind: string; blockedBy: number[]; delivers: string; criteria: string[]; layers: string[]; verify: string };

const KINDS = ["prefactor", "slice", "expand", "migrate", "contract", "integrate"];
const EDGES = ["native", "text"];
const LOCAL = "local";
const GITHUB = "github";
const SAY = "Say what to change: the granularity, the blocking edges, or tickets to merge or split.";
const REPO_NOTE = "Name the github repository as owner/name.";

const parse = (v: unknown) => (typeof v === "string" && "[{".includes(v.trim().charAt(0)) ? JSON.parse(v) : v);
const list = (v: unknown): any[] => { try { const x = parse(v); return Array.isArray(x) ? x : []; } catch { return []; } };
const nums = (v: unknown) => list(v).map((x) => Number(String(x).replace(/["'#\s]/g, "")));
/** The issue number of a reference that is an issue (#12, 12, …/issues/12), else undefined. */
const issueOf = (ref: unknown) => { const m = /^#?(\d+)$|\/issues\/(\d+)\b/.exec(String(ref ?? "").trim()); return m ? Number(m[1] ?? m[2]) : undefined; };

export const Setup = observe({ watch: ["var:tracker", "var:trackerRepo"] }, (d) => {
  const t = String(d.get("var:tracker") ?? "").trim();
  const ok = t === LOCAL || (t === GITHUB && /^[\w.-]+\/[\w.-]+$/.test(String(d.get("var:trackerRepo") ?? "").trim()));
  return ok ? { event: "configured", assign: { route: t } } : { event: "missing", assign: { route: "configure" } };
});

export const Configure = observe({ watch: ["form:tracker"] }, (d) => {
  const r = d.get("form:tracker") as Request | undefined;
  if (r?.status === "declined") return { event: "unconfigured", assign: { status: "unconfigured" } };
  if (r?.status !== "answered") return undefined;
  const v = r.answer?.value ?? {};
  const repo = String(v.trackerRepo ?? "").trim();
  if (v.tracker === GITHUB && !/^[\w.-]+\/[\w.-]+$/.test(repo)) return { event: "unusable", assign: { note: REPO_NOTE } };
  const assign: Record<string, unknown> = { tracker: v.tracker, trackerRepo: repo, note: "" };
  if (String(v.readyLabel ?? "").trim()) assign.readyLabel = String(v.readyLabel).trim();
  return { event: "configured", assign };
});

export const Reference = observe({ watch: ["var:reference"] }, (d) =>
  String(d.get("var:reference") ?? "").trim() ? { event: "given", assign: { route: "gather" } } : { event: "none", assign: { route: "explored" } });

export const Gather = observe({ watch: ["file:/context.md", "var:reference"] }, (d) => {
  const text = String(d.get("file:/context.md") ?? "");
  const problems: string[] = [];
  if (!/^## Body\s*\n\s*\S/m.test(text)) problems.push("context.md has no ## Body with the reference's text");
  if (issueOf(d.get("var:reference")) !== undefined && !/^## Comments\s*$/m.test(text)) problems.push("context.md has no ## Comments for the issue");
  return problems.length ? { event: "checkFailed", facts: { reason: `Check: ${problems.join("; ")}.` } } : "gathered";
});

export const Explored = observe({ watch: ["var:alreadyExplored"] }, (d) =>
  d.get("var:alreadyExplored") === true ? { event: "skip", assign: { route: "draft" } } : { event: "explore", assign: { route: "explore" } });

export const Explore = observe({ watch: ["file:/exploration.md"] }, (d) => {
  const text = String(d.get("file:/exploration.md") ?? "");
  const lacking = ["Glossary", "ADRs", "Prefactoring"].filter((h) => !new RegExp(`^## ${h}\\s*$`, "m").test(text));
  return lacking.length ? { event: "checkFailed", facts: { reason: `Check: exploration.md lacks ## ${lacking.join(", ## ")}.` } } : "explored";
});

/** Every rule of the breakdown a later step reads or the source makes binding; problems as an array. */
function breakdownProblems(tickets: Ticket[], feature: string): string[] {
  const p: string[] = [];
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(feature)) p.push(`feature must be a kebab-case slug, not "${feature}"`);
  if (!tickets.length) return [...p, "tickets is empty"];
  const by = new Map(tickets.map((t) => [t.n, t]));
  tickets.forEach((t, i) => {
    const id = `ticket ${t.n}`;
    if (t.n !== i + 1) p.push(`tickets must be numbered 1..${tickets.length} in order, found ${t.n} at position ${i + 1}`);
    if (!t.title) p.push(`${id} has no title`);
    if (!KINDS.includes(t.kind)) p.push(`${id} kind must be one of ${KINDS.join(", ")}, not "${t.kind}"`);
    if (!t.delivers) p.push(`${id} does not say what it delivers`);
    if (!t.criteria.length) p.push(`${id} has no acceptance criteria`);
    if (!t.verify) p.push(`${id} does not say how it is demoed or verified on its own`);
    if (t.kind === "slice" && new Set(t.layers).size < 2) p.push(`${id} is a slice through fewer than two layers`);
    for (const b of t.blockedBy) {
      if (!by.has(b)) p.push(`${id} is blocked by ${b}, which does not exist`);
      else if (b >= t.n) p.push(`${id} is blocked by ${b}: blockers must come first (lower numbers)`);
    }
  });
  // Transitive blockers, in number order (each blocker is lower, so one pass suffices).
  const above = new Map<number, Set<number>>();
  for (const t of tickets) { const s = new Set<number>(); for (const b of t.blockedBy) { s.add(b); (above.get(b) ?? []).forEach((x) => s.add(x)); } above.set(t.n, s); }
  const of = (k: string) => tickets.filter((t) => t.kind === k);
  const pre = of("prefactor");
  for (const t of pre) if (t.blockedBy.some((b) => by.get(b)?.kind !== "prefactor")) p.push(`prefactor ticket ${t.n} is blocked by a ticket that is not prefactoring`);
  for (const t of tickets) if (t.kind !== "prefactor") for (const q of pre) if (!above.get(t.n)?.has(q.n)) p.push(`ticket ${t.n} does not wait for prefactor ticket ${q.n}`);
  const exp = of("expand"), mig = of("migrate"), con = of("contract"), integ = of("integrate");
  if (exp.length || mig.length || con.length || integ.length) {
    if (exp.length !== 1) p.push(`a wide refactor needs exactly one expand ticket, found ${exp.length}`);
    if (!mig.length) p.push("a wide refactor needs at least one migrate batch");
    if (!con.length && !integ.length) p.push("a wide refactor needs a contract (or integrate) ticket");
    for (const m of mig) if (exp[0] && !m.blockedBy.includes(exp[0].n)) p.push(`migrate ticket ${m.n} is not blocked by the expand ticket ${exp[0].n}`);
    for (const c of [...con, ...integ]) for (const m of mig) if (!c.blockedBy.includes(m.n)) p.push(`${c.kind} ticket ${c.n} is not blocked by migrate batch ${m.n}`);
  }
  return p;
}

const normalise = (v: unknown): Ticket[] => list(v).map((t: any) => ({
  n: Number(String(t?.n ?? "").replace(/["'#\s]/g, "")),
  title: String(t?.title ?? "").trim(),
  kind: String(t?.kind ?? "").trim().toLowerCase(),
  blockedBy: nums(t?.blockedBy),
  delivers: String(t?.delivers ?? "").trim(),
  criteria: list(t?.criteria).map((c) => String(c).trim()).filter(Boolean),
  layers: list(t?.layers).map((c) => String(c).trim().toLowerCase()).filter(Boolean),
  verify: String(t?.verify ?? "").trim(),
}));

export const Draft = observe({ watch: ["var:tickets", "var:feature", "var:tries"] }, (d) => {
  const tickets = normalise(d.get("var:tickets"));
  const feature = String(d.get("var:feature") ?? "").replace(/["'\s]/g, "");
  const problems = breakdownProblems(tickets, feature);
  if (!problems.length) return { event: "drafted", assign: { ticketList: tickets, tries: 0 } };
  const tries = Number(d.get("var:tries") ?? 0) + 1;
  const reason = `Check: ${problems.slice(0, 6).join("; ")}.`;
  return tries >= 3 ? { event: "checkFailed", facts: { reason } } : { event: "revise", facts: { reason }, assign: { tries } };
});

export const Quiz = observe({ watch: ["form:breakdown"] }, (d) => {
  const r = d.get("form:breakdown") as Request | undefined;
  if (r?.status === "declined") return { event: "cancelled", assign: { status: "cancelled" } };
  const v = r?.answer?.value;
  if (!v) return undefined;
  if (v.decision === "approve") return { event: "approved", assign: { feedback: "", note: "" } };
  const parts: string[] = [];
  if (v.granularity && v.granularity !== "right") parts.push(`Granularity: ${v.granularity}.`);
  if (v.edgesCorrect === false) parts.push("Some blocking edges are wrong.");
  if (String(v.changes ?? "").trim()) parts.push(String(v.changes).trim());
  if (!parts.length) return { event: "unusable", assign: { note: SAY } };
  const feedback = parts.join(" ");
  return { event: "changes", facts: { reason: feedback }, assign: { feedback, note: "" } };
});

export const Mode = observe({ watch: ["var:tracker"] }, (d) =>
  d.get("var:tracker") === LOCAL ? { event: "local", assign: { route: LOCAL } } : { event: "tracker", assign: { route: GITHUB } });

export const WriteTickets = observe({ watch: ["var:ticketFiles"] }, (d) => (list(d.get("var:ticketFiles")).length ? "published" : undefined));

export const RenderIssues = observe({ watch: ["var:issueDrafts"] }, (d) => (list(d.get("var:issueDrafts")).length ? "rendered" : undefined));

/** The record of created issues against the drafts: every ticket once, edges mapped to real numbers, blockers first. */
function recordProblems(drafts: any[], issues: any[], edges: string, parent: number | undefined, posted: string): string[] {
  const p: string[] = [];
  if (!EDGES.includes(edges)) p.push(`edges must be native or text, not "${edges}"`);
  if (!posted.trim()) p.push("posted.md is empty");
  const num = new Map<number, number>();
  for (const dr of drafts) {
    const recs = issues.filter((i) => Number(String(i?.n).replace(/["'#\s]/g, "")) === Number(dr.n));
    if (recs.length !== 1) { p.push(`ticket ${dr.n} has ${recs.length} records, not one`); continue; }
    const number = Number(String(recs[0].number).replace(/["'#\s]/g, ""));
    if (!(number > 0)) p.push(`ticket ${dr.n} has no issue number`); else num.set(Number(dr.n), number);
  }
  for (const dr of drafts) {
    const rec = issues.find((i) => Number(String(i?.n).replace(/["'#\s]/g, "")) === Number(dr.n));
    const own = num.get(Number(dr.n));
    if (!rec || !own) continue;
    const want = (dr.blockedBy as number[]).map((b) => num.get(Number(b))).filter((x): x is number => !!x).sort((a, b) => a - b);
    const got = nums(rec.blockedBy).sort((a, b) => a - b);
    if (want.join(",") !== got.join(",")) p.push(`issue #${own} (ticket ${dr.n}) is blocked by [${got.map((x) => `#${x}`).join(", ")}], its ticket by [${want.map((x) => `#${x}`).join(", ")}]`);
    for (const b of want) if (b >= own) p.push(`issue #${own} was published before its blocker #${b}`);
    if (parent !== undefined && Number(String(rec.parent ?? "").replace(/["'#\s]/g, "")) !== parent) p.push(`issue #${own} is not recorded as a sub-issue of #${parent}`);
  }
  return p;
}

export const PostIssues = observe({ watch: ["var:issues", "var:edges", "var:issueDrafts", "var:reference", "file:/posted.md", "var:rechecks"] }, (d) => {
  const drafts = list(d.get("var:issueDrafts"));
  const issues = list(d.get("var:issues"));
  const edges = String(d.get("var:edges") ?? "").replace(/["'\s]/g, "").toLowerCase();
  const problems = recordProblems(drafts, issues, edges, issueOf(d.get("var:reference")), String(d.get("file:/posted.md") ?? ""));
  if (!problems.length) return { event: "published", assign: { rechecks: 0 } };
  const rechecks = Number(d.get("var:rechecks") ?? 0) + 1;
  const reason = `Check: ${problems.slice(0, 6).join("; ")}.`;
  const posted = issues.map((i) => `#${String(i?.number ?? "?").replace(/["'#\s]/g, "")}`);
  return rechecks >= 2 ? { event: "checkFailed", facts: { reason, posted } } : { event: "recheck", facts: { reason }, assign: { rechecks } };
});
