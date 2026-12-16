// Followup's triggers. Collect checks the lanes the agent returned against the source's rules
// (every issue in exactly one place, lanes by layer, issues in landing order) and sends them back,
// at most three tries. Lanes joins the lane children; Handoff checks the hand-off's flags.
import { observe } from "@statewalker/fsm.process/triggers";

type Issue = { ref: string; number: number; kind: string; buildsOn?: string[] };
type LaneIn = { repo: string; layer: number; issues: Issue[] };
type Job = { status: string };

const parse = (v: unknown) =>
  typeof v === "string" && /^[[{]/.test(v.trim()) ? JSON.parse(v) : v;
const norm = (r: unknown) => String(r ?? "").replace(/["'\s]/g, "").toLowerCase();

// The landing order of a lane: dependencies first, then bugs before features, then by number.
function landingOrder(issues: Issue[]): { order: string[]; cycle: boolean } {
  const inLane = new Set(issues.map((i) => norm(i.ref)));
  const placed = new Set<string>();
  const order: string[] = [];
  const left = issues.slice();
  while (left.length) {
    const ready = left.filter((i) =>
      (i.buildsOn ?? []).every((b) => !inLane.has(norm(b)) || placed.has(norm(b))),
    );
    if (!ready.length) return { order, cycle: true };
    ready.sort(
      (a, b) =>
        (a.kind === "bug" ? 0 : 1) - (b.kind === "bug" ? 0 : 1) || Number(a.number) - Number(b.number),
    );
    const next = ready[0];
    order.push(norm(next.ref));
    placed.add(norm(next.ref));
    left.splice(left.indexOf(next), 1);
  }
  return { order, cycle: false };
}

function problems(found: unknown, lanes: unknown, setAside: unknown): string[] {
  const out: string[] = [];
  const f = parse(found);
  const l = parse(lanes);
  const s = parse(setAside);
  if (!Array.isArray(f)) return ["found is not a list of owner/repo#n"];
  if (!Array.isArray(l)) return ["lanes is not a list"];
  if (!Array.isArray(s)) return ["setAside is not a list"];
  const seen = new Map<string, number>();
  for (const lane of l as LaneIn[]) {
    for (const i of lane.issues ?? []) {
      seen.set(norm(i.ref), (seen.get(norm(i.ref)) ?? 0) + 1);
      if (!norm(i.ref).startsWith(`${norm(lane.repo)}#`)) out.push(`${i.ref} is not in ${lane.repo}`);
    }
    const { order, cycle } = landingOrder(lane.issues ?? []);
    if (cycle) out.push(`the issues of ${lane.repo} build on each other in a cycle`);
    else if (order.join(",") !== (lane.issues ?? []).map((i) => norm(i.ref)).join(","))
      out.push(`${lane.repo} is not in landing order: expected ${order.join(", ")}`);
    if (!(lane.issues ?? []).length) out.push(`lane ${lane.repo} has no issue`);
  }
  for (const a of s as { ref: string; reason?: string }[]) {
    seen.set(norm(a.ref), (seen.get(norm(a.ref)) ?? 0) + 1);
    if (!String(a.reason ?? "").trim()) out.push(`${a.ref} is set aside without a reason`);
  }
  for (const r of f as string[]) {
    const n = seen.get(norm(r)) ?? 0;
    if (n !== 1) out.push(`${r} sits in ${n} places, not exactly one`);
  }
  for (const k of seen.keys()) if (!(f as string[]).map(norm).includes(k)) out.push(`${k} is not in found`);
  const layers = (l as LaneIn[]).map((x) => Number(x.layer));
  for (let i = 1; i < layers.length; i++)
    if (!(layers[i - 1] <= layers[i])) out.push("lanes are not ordered by layer");
  return out;
}

const slugOf = (repo: string) => repo.replace(/[^A-Za-z0-9]+/g, "-");

export const Collect = observe(
  { watch: ["var:found", "var:lanes", "var:setAside", "file:/collect.md", "var:collectTries"] },
  (d) => {
    if (!d.get("file:/collect.md")) return undefined;
    const p = problems(d.get("var:found"), d.get("var:lanes"), d.get("var:setAside"));
    const tries = Number(d.get("var:collectTries") ?? 0) + 1;
    if (p.length && tries >= 3) return { event: "checkFailed", assign: { collectTries: tries, collectProblems: p } };
    if (p.length) return { event: "recollect", facts: { reason: p.join("; ") }, assign: { collectTries: tries } };
    const lanes = parse(d.get("var:lanes")) as LaneIn[];
    const laneList = lanes.map((l) => ({ ...l, slug: slugOf(l.repo) }));
    return laneList.length
      ? { event: "collected", assign: { laneList, collectTries: 0 } }
      : { event: "nothingToDo", assign: { laneList, collectTries: 0 } };
  },
);

export const Lanes = observe({ watch: ["job:*", "var:pending"] }, (d) => {
  const keys = (d.get("var:pending") as string[] | undefined) ?? [];
  const jobs = keys.map((k) => d.get(`job:${k}`) as Job | undefined);
  return keys.length && jobs.every((j) => j?.status === "done") ? "lanesDone" : undefined;
});

export const Aggregate = observe({ watch: ["var:summary"] }, (d) =>
  d.get("var:summary") ? "aggregated" : undefined,
);

export const Handoff = observe(
  { watch: ["var:progress", "var:flagged", "file:/report.md", "var:summary"] },
  (d) => {
    const summary = d.get("var:summary") as { waiting?: unknown[] } | undefined;
    const report = String(d.get("file:/report.md") ?? "");
    if (!d.get("var:progress") || !report.trim()) return "failed";
    if (!(summary?.waiting ?? []).length) return "resolved";
    const flagged = norm(d.get("var:flagged"));
    const leads = /^\W*waiting on human/i.test(report.trim());
    return leads && (flagged === "ready-for-human" || flagged === "comment") ? "waitingOnHuman" : "failed";
  },
);
