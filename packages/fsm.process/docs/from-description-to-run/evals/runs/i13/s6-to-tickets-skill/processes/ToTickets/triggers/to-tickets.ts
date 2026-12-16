import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };
type Ticket = { number: number; title: string; kind: string; blockedBy: number[]; delivers: string; criteria: string[] };

const KINDS = ["slice", "prefactor", "expand", "migrate", "contract", "integrate"];
const parse = (v: unknown) => (typeof v === "string" && /^[\[{]/.test(v.trim()) ? JSON.parse(v) : v);
const heading = (text: string, h: string) => new RegExp(`^${h}\\s*$`, "m").test(text);

// The rules of a ticket list: what Draft's outcome promises.
function ticketProblems(list: any, slug: unknown): string[] {
  const out: string[] = [];
  if (!Array.isArray(list) || list.length === 0) return ["tickets is not a non-empty list"];
  const nums = list.map((t: any) => Number(t?.number));
  nums.forEach((n: number, i: number) => { if (n !== i + 1) out.push(`ticket at position ${i + 1} is numbered ${list[i]?.number}, not ${i + 1}`); });
  const kind = (n: number) => list[n - 1]?.kind;
  for (const t of list as Ticket[]) {
    const n = Number(t.number);
    if (!String(t.title ?? "").trim()) out.push(`ticket ${n} has no title`);
    if (!String(t.delivers ?? "").trim()) out.push(`ticket ${n} does not say what it delivers`);
    if (!Array.isArray(t.criteria) || !t.criteria.some((c) => String(c).trim())) out.push(`ticket ${n} has no acceptance criteria`);
    if (!KINDS.includes(t.kind)) out.push(`ticket ${n} has kind ${JSON.stringify(t.kind)}, not one of ${KINDS.join(", ")}`);
    const by = Array.isArray(t.blockedBy) ? t.blockedBy.map(Number) : [];
    if (!Array.isArray(t.blockedBy)) out.push(`ticket ${n} has no blockedBy list`);
    for (const b of by) {
      if (!nums.includes(b)) out.push(`ticket ${n} is blocked by ${b}, which does not exist`);
      else if (b >= n) out.push(`ticket ${n} is blocked by ${b}, which is not numbered before it (blockers first)`);
    }
    if (t.kind === "prefactor" && list.some((o: Ticket) => o.kind !== "prefactor" && Number(o.number) < n)) out.push(`prefactor ticket ${n} comes after other work`);
    if (t.kind === "migrate" && !by.some((b) => kind(b) === "expand")) out.push(`migrate ticket ${n} is not blocked by an expand ticket`);
    if (t.kind === "contract" || t.kind === "integrate") {
      for (const m of list.filter((o: Ticket) => o.kind === "migrate")) if (!by.includes(Number(m.number))) out.push(`${t.kind} ticket ${n} is not blocked by migrate ticket ${m.number}`);
    }
  }
  if (list.some((t: Ticket) => t.kind === "expand") && !list.some((t: Ticket) => t.kind === "contract" || t.kind === "integrate")) out.push("an expand ticket has no contract ticket after it");
  if (typeof slug !== "string" || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) out.push(`featureSlug ${JSON.stringify(slug)} is not kebab-case`);
  return out;
}

export const CheckSetup = observe({ watch: ["var:tracker"] }, (d) => {
  const t = d.get("var:tracker");
  return t === "local" || t === "issues" ? { event: "given", assign: { setupRoute: "given" } } : { event: "missing", assign: { setupRoute: "missing" } };
});

export const AskSetup = observe({ watch: ["form:setup"] }, (d) => {
  const r = d.get("form:setup") as Request | undefined;
  if (r?.status === "declined") return { event: "unconfigured", assign: { setupStatus: "unconfigured" } };
  return r?.status === "answered" ? { event: "configured", assign: { tracker: r.answer?.value?.tracker } } : undefined;
});

export const Gather = observe({ watch: ["file:/context.md", "var:parentIssue"] }, (d) => {
  const text = d.get("file:/context.md") as string | undefined;
  if (text === undefined) return undefined;
  return heading(text, "## Source") && heading(text, "## Work") ? "gathered" : "failed";
});

export const ExploreDecision = observe({ watch: ["var:alreadyExplored"] }, (d) =>
  d.get("var:alreadyExplored") === true
    ? { event: "skip", assign: { exploreRoute: "skip", tries: 0 } }
    : { event: "explore", assign: { exploreRoute: "explore" } },
);

export const Explore = observe({ watch: ["file:/exploration.md"] }, (d) => {
  const text = d.get("file:/exploration.md") as string | undefined;
  if (text === undefined) return undefined;
  return heading(text, "## Glossary") && heading(text, "## ADRs") && heading(text, "## Prefactoring")
    ? { event: "explored", assign: { tries: 0 } }
    : "failed";
});

export const Draft = observe({ watch: ["var:tickets", "var:featureSlug", "var:tries"] }, (d) => {
  const raw = d.get("var:tickets");
  if (raw === undefined) return undefined;
  let list: any;
  try { list = parse(raw); } catch { list = undefined; }
  const slug = String(d.get("var:featureSlug") ?? "").replace(/["'\s]/g, "");
  const problems = ticketProblems(list, slug);
  if (problems.length === 0) return { event: "drafted", assign: { ticketList: list, slug } };
  const tries = Number(d.get("var:tries") ?? 0) + 1;
  if (tries >= 3) return { event: "checkFailed", assign: { tries, draftProblems: problems } };
  return { event: "checkRejected", facts: { reason: `Check: ${problems.join("; ")}` }, assign: { tries, draftProblems: problems } };
});

export const Quiz = observe({ watch: ["form:breakdown"] }, (d) => {
  const r = d.get("form:breakdown") as Request | undefined;
  if (r?.status === "declined") return { event: "cancelled", assign: { quizDecision: "declined" } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  const feedback = String(v.feedback ?? "").trim();
  if (v.decision === "revise" && !feedback) return { event: "unclear", assign: { quizDecision: "revise", note: "Say what to change: a revise needs feedback." } };
  if (v.decision === "revise") return { event: "revise", facts: { reason: feedback }, assign: { quizDecision: "revise", feedback, note: "", tries: 0 } };
  return { event: "approved", assign: { quizDecision: "approve", note: "" } };
});

export const PublishRoute = observe({ watch: ["var:tracker"] }, (d) =>
  d.get("var:tracker") === "issues" ? { event: "issues", assign: { publishRoute: "issues" } } : { event: "local", assign: { publishRoute: "local" } },
);

export const WriteLocal = observe({ watch: ["var:written", "var:ticketList"] }, (d) => {
  const written = d.get("var:written") as string[] | undefined;
  const list = d.get("var:ticketList") as unknown[] | undefined;
  return written && list && written.length === list.length ? "published" : undefined;
});

export const RenderIssues = observe({ watch: ["var:issueBodies"] }, (d) => (Array.isArray(d.get("var:issueBodies")) ? "rendered" : undefined));

export const PublishIssues = observe({ watch: ["var:posted", "var:issueBodies"] }, (d) => {
  const raw = d.get("var:posted");
  if (raw === undefined) return undefined;
  let posted: any;
  try { posted = parse(raw); } catch { posted = []; }
  const list = Array.isArray(posted) ? posted : [];
  const have = new Set(list.filter((p: any) => String(p?.issue ?? "").replace(/[#"'\s]/g, "")).map((p: any) => Number(p.number)));
  const bodies = (d.get("var:issueBodies") as { number: number }[] | undefined) ?? [];
  const missing = bodies.filter((b) => !have.has(Number(b.number))).map((b) => b.number);
  return missing.length === 0
    ? { event: "published", assign: { postedIssues: list } }
    : { event: "checkFailed", assign: { postedIssues: list, unposted: missing } };
});
