import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };
type Ticket = {
  number: number;
  title: string;
  slug: string;
  kind: string;
  blockedBy: number[];
  delivers: string;
  criteria: string[];
};

const KINDS = ["prefactor", "slice", "expand", "migrate", "contract", "integrate"];
const parse = (v: unknown) => {
  try {
    return typeof v === "string" ? JSON.parse(v) : v;
  } catch {
    return undefined;
  }
};
const num = (v: unknown) => Number(String(v).replace(/[#"'\s]/g, ""));

// The checks every draft must pass; returns the problems found, as sentences about the tickets.
function problemsOf(raw: unknown, slug: unknown, breakdown: unknown): string[] {
  const problems: string[] = [];
  const list = parse(raw);
  if (!Array.isArray(list) || list.length === 0) {
    problems.push("tickets is not a non-empty JSON array");
    return problems;
  }
  if (!breakdown) problems.push("breakdown.md is missing");
  if (typeof slug !== "string" || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug))
    problems.push("featureSlug is not a kebab-case slug");
  const tickets = list as Ticket[];
  const kindOf = new Map<number, string>();
  tickets.forEach((t) => kindOf.set(num(t?.number), String(t?.kind)));
  const migrates = tickets.filter((t) => t?.kind === "migrate").map((t) => num(t.number));
  tickets.forEach((t, i) => {
    const n = num(t?.number);
    const label = `ticket ${i + 1}`;
    if (n !== i + 1) problems.push(`${label} is numbered ${t?.number}, not ${i + 1}`);
    if (!String(t?.title ?? "").trim()) problems.push(`${label} has no title`);
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(String(t?.slug ?? ""))) problems.push(`${label} has no kebab-case slug`);
    if (!String(t?.delivers ?? "").trim()) problems.push(`${label} does not say what it delivers`);
    if (!Array.isArray(t?.criteria) || t.criteria.filter((c) => String(c).trim()).length === 0)
      problems.push(`${label} has no acceptance criterion`);
    if (!KINDS.includes(String(t?.kind))) problems.push(`${label} has kind ${t?.kind}, not one of ${KINDS.join(", ")}`);
    const blockers = Array.isArray(t?.blockedBy) ? t.blockedBy.map(num) : [];
    if (!Array.isArray(t?.blockedBy)) problems.push(`${label} has no blockedBy list`);
    for (const b of blockers)
      if (!(b >= 1 && b < i + 1))
        problems.push(`${label} is blocked by ${b}, which is not an earlier ticket (blockers come first)`);
    if (t?.kind === "prefactor" && blockers.some((b) => kindOf.get(b) !== "prefactor"))
      problems.push(`${label} is a prefactor blocked by a ticket that is not a prefactor (prefactoring comes first)`);
    if (t?.kind === "migrate" && !blockers.some((b) => kindOf.get(b) === "expand"))
      problems.push(`${label} is a migrate batch not blocked by an expand ticket`);
    if ((t?.kind === "contract" || t?.kind === "integrate") && migrates.some((m) => !blockers.includes(m)))
      problems.push(`${label} (${t.kind}) is not blocked by every migrate batch`);
  });
  return problems;
}

// Is the published list one issue per ticket, with each ticket's blockers as their issues?
function publishProblemsOf(raw: unknown, tickets: Ticket[]): string[] {
  const problems: string[] = [];
  const list = parse(raw);
  if (!Array.isArray(list)) {
    problems.push("published is not a JSON array");
    return problems;
  }
  const issueOf = new Map<number, number>();
  for (const p of list) issueOf.set(num(p?.ticket), num(p?.issue));
  for (const t of tickets) {
    const issue = issueOf.get(num(t.number));
    if (!(issue && issue > 0)) {
      problems.push(`ticket ${t.number} has no issue`);
      continue;
    }
    const entry = list.find((p: any) => num(p?.ticket) === num(t.number));
    const got = (Array.isArray(entry?.blockedBy) ? entry.blockedBy : []).map(num).sort();
    const want = t.blockedBy.map((b) => issueOf.get(num(b))).sort();
    if (JSON.stringify(got) !== JSON.stringify(want))
      problems.push(`ticket ${t.number} (#${issue}) is blocked by ${got.join(",") || "nothing"}, not ${want.join(",") || "nothing"}`);
  }
  return problems;
}

export const Configured = observe({ watch: ["var:tracker"] }, (d) => {
  const t = d.get("var:tracker");
  return t === "local" || t === "github"
    ? { event: "given", assign: { route: "given" } }
    : { event: "missing", assign: { route: "missing" } };
});

export const AskTracker = observe({ watch: ["form:tracker"] }, (d) => {
  const r = d.get("form:tracker") as Request | undefined;
  if (r?.status === "declined") return { event: "unconfigured", assign: { status: "unconfigured" } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  return {
    event: "configured",
    assign: { tracker: v.tracker, readyLabel: String(v.readyLabel ?? "").trim() || "ready-for-agent", status: "configured" },
  };
});

export const Gather = observe({ watch: ["file:/context.md", "var:parentIssue"] }, (d) => {
  const context = d.get("file:/context.md") as string | undefined;
  const raw = d.get("var:parentIssue");
  if (!context || raw === undefined) return undefined;
  const parent = String(raw).replace(/[#"'`\s]/g, "").toLowerCase();
  if (parent !== "none" && !/^\d+$/.test(parent)) return "failed";
  return { event: "gathered", assign: { parent, tries: 0 } };
});

export const Draft = observe(
  { watch: ["var:tickets", "var:featureSlug", "file:/breakdown.md", "var:tries"] },
  (d) => {
    const raw = d.get("var:tickets");
    if (raw === undefined) return undefined;
    const problems = problemsOf(raw, d.get("var:featureSlug"), d.get("file:/breakdown.md"));
    const tries = ((d.get("var:tries") as number | undefined) ?? 0) + 1;
    if (problems.length === 0) return { event: "drafted", assign: { ticketList: parse(raw), tries: 0, checkProblems: "" } };
    if (tries >= 3) return { event: "checkFailed", assign: { tries, checkProblems: problems.join("; ") } };
    return { event: "sendBack", facts: { reason: `Check: ${problems.join("; ")}.` }, assign: { tries } };
  },
);

export const Quiz = observe({ watch: ["form:breakdown"] }, (d) => {
  const r = d.get("form:breakdown") as Request | undefined;
  if (r?.status === "declined") return { event: "cancelled", assign: { status: "cancelled", note: "" } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  const feedback = String(v.feedback ?? "").trim();
  if (v.decision === "approve") return { event: "approve", assign: { note: "", status: "approved" } };
  if (!feedback)
    return {
      event: "unclear",
      assign: { note: "You asked for changes without saying which: name the tickets to merge or split, or the edges that are wrong." },
    };
  return {
    event: "revise",
    facts: { reason: `The user asked for changes: ${feedback}` },
    assign: { feedback, note: "", tries: 0 },
  };
});

export const Route = observe({ watch: ["var:tracker"] }, (d) => {
  const t = d.get("var:tracker");
  if (t === "local") return { event: "local", assign: { publishTo: "local" } };
  if (t === "github") return { event: "github", assign: { publishTo: "github" } };
  return undefined;
});

export const WriteFiles = observe({ watch: ["var:written", "var:ticketList"] }, (d) => {
  const written = d.get("var:written") as string[] | undefined;
  const tickets = d.get("var:ticketList") as Ticket[] | undefined;
  return written && tickets && written.length === tickets.length ? "published" : undefined;
});

export const Publish = observe({ watch: ["var:published", "file:/posted.md", "var:ticketList"] }, (d) => {
  const raw = d.get("var:published");
  if (raw === undefined || !d.get("file:/posted.md")) return undefined;
  const problems = publishProblemsOf(raw, (d.get("var:ticketList") as Ticket[] | undefined) ?? []);
  return problems.length === 0
    ? { event: "published", assign: { issues: parse(raw) } }
    : { event: "checkFailed", assign: { publishProblems: problems.join("; ") } };
});
