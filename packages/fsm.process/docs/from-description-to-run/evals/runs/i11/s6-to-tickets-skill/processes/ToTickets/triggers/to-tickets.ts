// ToTickets triggers. Draft's trigger holds the breakdown's structural checks (blocking edges,
// dependency order, prefactoring first, expand–contract); PostIssues' checks every ticket got an issue.
import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };
type Ticket = { n: number; slug: string; title: string; kind: string; delivers: string; criteria: string[]; blockedBy: number[] };

const KINDS = ["prefactor", "slice", "expand", "migrate", "contract", "integrate"];
const parse = (v: unknown) => (typeof v === "string" && /^[\[{]/.test(v.trim()) ? JSON.parse(v) : v);

// Problems of a breakdown, as a list (never a bare string: P2).
function problems(raw: unknown, slug: unknown): string[] {
  const out: string[] = [];
  let list: any;
  try { list = parse(raw); } catch { return ["tickets is not valid JSON"]; }
  if (!Array.isArray(list) || list.length === 0) return ["tickets must be a non-empty array"];
  if (typeof slug !== "string" || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug.replace(/["'\s]/g, ""))) out.push("featureSlug must be kebab-case");
  const ts = list as Ticket[];
  ts.forEach((t, i) => {
    const n = Number(t?.n);
    const id = `ticket ${i + 1}`;
    if (n !== i + 1) out.push(`${id} is numbered ${t?.n}, expected ${i + 1} (number from 1 in order)`);
    if (!String(t?.title ?? "").trim()) out.push(`${id} has no title`);
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(String(t?.slug ?? ""))) out.push(`${id} slug must be kebab-case`);
    if (!KINDS.includes(String(t?.kind))) out.push(`${id} kind must be one of ${KINDS.join(", ")}`);
    if (!String(t?.delivers ?? "").trim()) out.push(`${id} does not say what it delivers`);
    if (!Array.isArray(t?.criteria) || !t.criteria.some((c) => String(c).trim())) out.push(`${id} has no acceptance criteria`);
    const bs = Array.isArray(t?.blockedBy) ? t.blockedBy.map(Number) : [NaN];
    for (const b of bs) {
      if (!Number.isInteger(b) || b < 1 || b > ts.length) out.push(`${id} is blocked by ${b}, which is not a ticket`);
      else if (b >= i + 1) out.push(`${id} is blocked by ticket ${b}, which does not come before it (blockers first, no cycles)`);
    }
  });
  const kind = (k: string) => ts.filter((t) => t?.kind === k).map((t) => Number(t.n));
  const pre = kind("prefactor");
  const lastPre = Math.max(0, ...pre);
  for (const t of ts) {
    if (t?.kind !== "prefactor" && Number(t?.n) < lastPre) out.push(`ticket ${t?.n} comes before prefactor ticket ${lastPre} (prefactoring first)`);
    if (t?.kind === "prefactor" && (t.blockedBy ?? []).some((b) => !pre.includes(Number(b)))) out.push(`prefactor ticket ${t.n} is blocked by a non-prefactor ticket`);
  }
  const migrates = kind("migrate");
  const expands = kind("expand");
  for (const t of ts) {
    const bs = (t?.blockedBy ?? []).map(Number);
    if (t?.kind === "migrate" && !bs.some((b) => expands.includes(b))) out.push(`migrate ticket ${t.n} is not blocked by an expand ticket`);
    if ((t?.kind === "contract" || t?.kind === "integrate") && !migrates.every((m) => bs.includes(m)))
      out.push(`${t.kind} ticket ${t.n} is not blocked by every migrate ticket (${migrates.join(", ")})`);
  }
  return out;
}

export const CheckTracker = observe({ watch: ["var:tracker"] }, (d) => {
  const t = d.get("var:tracker") as string | undefined;
  return t === "local" || t === "github" ? { event: "given", assign: { trackerKind: t } } : "missing";
});

export const AskTracker = observe({ watch: ["form:tracker"] }, (d) => {
  const r = d.get("form:tracker") as Request | undefined;
  if (r?.status === "declined") return { event: "unconfigured", assign: { trackerAnswer: "declined" } };
  if (r?.status !== "answered") return undefined;
  return r.answer?.value?.choice === "github"
    ? { event: "github", assign: { trackerKind: "github" } }
    : { event: "local", assign: { trackerKind: "local" } };
});

export const Gather = observe({ watch: ["file:/context.md", "var:reference"], }, (d) => {
  const text = d.get("file:/context.md") as string | undefined;
  if (!text) return undefined;
  if (!/^## Work\s*$/m.test(text)) return "failed";
  if (d.get("var:reference") && !/^## Reference\s*$/m.test(text)) return "failed";
  return "gathered";
});

export const Explore = observe({ watch: ["file:/exploration.md"] }, (d) => {
  const text = d.get("file:/exploration.md") as string | undefined;
  if (!text) return undefined;
  const ok = ["Glossary", "ADRs", "Prefactoring"].every((h) => new RegExp(`^## ${h}\\s*$`, "m").test(text));
  return ok ? { event: "explored", assign: { tries: 0 } } : "failed";
});

export const Draft = observe({ watch: ["var:tickets", "var:featureSlug", "var:tries"] }, (d) => {
  const raw = d.get("var:tickets");
  if (raw === undefined) return undefined;
  const slug = d.get("var:featureSlug");
  const found = problems(raw, slug);
  const tries = Number(d.get("var:tries") ?? 0) + 1;
  if (found.length === 0)
    return { event: "drafted", assign: { ticketList: parse(raw), slugName: String(slug).replace(/["'\s]/g, ""), tries: 0, lastProblems: "" } };
  const reason = `The breakdown breaks these rules: ${found.join("; ")}`;
  if (tries >= 3) return { event: "checkFailed", assign: { tries, lastProblems: reason } };
  return { event: "sendBack", facts: { reason }, assign: { tries, lastProblems: reason } };
});

export const Quiz = observe({ watch: ["form:breakdown"] }, (d) => {
  const r = d.get("form:breakdown") as Request | undefined;
  if (r?.status === "declined") return { event: "cancelled", assign: { quizAnswer: "declined" } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "approve") return { event: "approve", assign: { quizAnswer: "approve", note: "" } };
  const feedback = String(v.feedback ?? "").trim();
  if (!feedback)
    return { event: "unclear", assign: { quizAnswer: "revise", note: "You asked for changes: say which (merge, split, granularity or blocking edges)." } };
  return { event: "revise", facts: { reason: feedback }, assign: { quizAnswer: "revise", feedback, note: "", tries: 0 } };
});

export const Where = observe({ watch: ["var:trackerKind"] }, (d) =>
  d.get("var:trackerKind") === "github" ? { event: "github", assign: { route: "github" } } : { event: "local", assign: { route: "local" } },
);

export const WriteLocal = observe({ watch: ["var:written"] }, (d) => {
  const w = d.get("var:written") as string[] | undefined;
  return Array.isArray(w) && w.length ? "published" : undefined;
});

export const RenderIssues = observe({ watch: ["var:issueDrafts"] }, (d) => {
  const w = d.get("var:issueDrafts") as unknown[] | undefined;
  return Array.isArray(w) && w.length ? "rendered" : undefined;
});

export const PostIssues = observe({ watch: ["var:posted", "var:issueDrafts", "file:/posted.md"] }, (d) => {
  const raw = d.get("var:posted");
  if (raw === undefined || !d.get("file:/posted.md")) return undefined;
  let list: any;
  try { list = parse(raw); } catch { list = []; }
  const drafts = (d.get("var:issueDrafts") as { n: number }[] | undefined) ?? [];
  const ids = new Map<number, string>();
  for (const p of Array.isArray(list) ? list : []) {
    const id = String(p?.id ?? "").replace(/["'#\s]/g, "");
    if (id) ids.set(Number(p?.n), id);
  }
  const missing = drafts.filter((t) => !ids.has(Number(t.n))).map((t) => t.n);
  if (missing.length) return { event: "failed", assign: { missingTickets: missing } };
  return { event: "published", assign: { issueIds: Object.fromEntries(ids) } };
});
