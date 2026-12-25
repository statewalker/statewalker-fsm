import { observe } from "@statewalker/fsm.process/triggers";

const parse = (v: unknown) => (typeof v === "string" && "[{".includes(v.trim().charAt(0)) ? JSON.parse(v) : v);
type Issue = { ref: string; number: number; kind: string; buildsOn?: string };
type LaneT = { repo: string; layer: number; issues: Issue[] };
// Problems of the lanes, as a list (never an event).
const laneProblems = (lanes: unknown, setAside: unknown): string[] => {
  const p: string[] = [];
  if (!Array.isArray(lanes)) return ["lanes is not a JSON array"];
  if (!Array.isArray(setAside)) p.push("setAside is not a JSON array");
  const seen = new Set<string>();
  let layer = -Infinity;
  for (const l of lanes as LaneT[]) {
    if (!l?.repo || typeof l.layer !== "number") { p.push("a lane lacks repo or a numeric layer"); continue; }
    if (l.layer < layer) p.push(`lane ${l.repo} (layer ${l.layer}) comes after a higher layer`);
    layer = l.layer;
    if (!Array.isArray(l.issues) || l.issues.length === 0) { p.push(`lane ${l.repo} has no issues`); continue; }
    let feature = false;
    for (const i of l.issues) {
      if (!i?.ref || !["bug", "feature"].includes(i.kind)) p.push(`an issue of ${l.repo} lacks ref or kind bug|feature`);
      if (!String(i.ref).startsWith(l.repo + "#")) p.push(`${i.ref} is not in ${l.repo}`);
      if (i.kind === "feature") feature = true;
      else if (feature) p.push(`bug ${i.ref} comes after a feature in ${l.repo}`);
      if (seen.has(i.ref)) p.push(`${i.ref} appears twice`);
      seen.add(i.ref);
    }
  }
  for (const s of (Array.isArray(setAside) ? setAside : []) as { ref: string; reason: string }[]) {
    if (!s?.ref || !String(s.reason ?? "").trim()) p.push("a set-aside issue lacks ref or reason");
    if (seen.has(s.ref)) p.push(`${s.ref} is both in a lane and set aside`);
    seen.add(s.ref);
  }
  return p;
};

export const Collect = observe({ watch: ["var:lanes", "var:setAside", "file:/lanes.md", "var:tries"] }, (d) => {
  if (d.get("var:lanes") === undefined || !d.get("file:/lanes.md")) return undefined;
  let lanes: unknown, setAside: unknown;
  try { lanes = parse(d.get("var:lanes")); setAside = parse(d.get("var:setAside")); } catch { lanes = undefined; }
  const problems = laneProblems(lanes, setAside);
  const tries = (d.get("var:tries") as number | undefined) ?? 0;
  if (problems.length) {
    return tries >= 2
      ? { event: "checkFailed", assign: { tries: 0 } }
      : { event: "recheck", facts: { reason: `Check: ${problems.join("; ")}.` }, assign: { tries: tries + 1 } };
  }
  const list = lanes as LaneT[];
  return list.length
    ? { event: "collected", assign: { laneList: list, setAsideList: setAside, tries: 0 } }
    : { event: "nothingToDo", assign: { laneList: [], setAsideList: setAside, tries: 0 } };
});

type Job = { status: string; outcome?: { status: string; event?: string } };
export const RunLanes = observe({ watch: ["job:*", "var:pending"] }, (d) => {
  const keys = (d.get("var:pending") as string[] | undefined) ?? [];
  const jobs = keys.map((k) => d.get(`job:${k}`) as Job | undefined);
  return keys.length && jobs.every((j) => j?.status === "done") ? "lanesEnded" : undefined;
});

export const Gather = observe({ watch: ["file:/results.json"] }, (d) => (d.get("file:/results.json") ? "gathered" : undefined));

const handoffProblems = (h: any, progress: string, report: string, results: any): string[] => {
  const p: string[] = [];
  const waiting = waitingItems(results);
  if (h?.progressPosted !== true) p.push("handoff.progressPosted is not true");
  if (!["ready-for-human", "wayfinder-comment", "none"].includes(h?.label)) p.push("handoff.label is not ready-for-human, wayfinder-comment or none");
  if ((h?.label === "none") !== (waiting.length === 0)) p.push("handoff.label must be none exactly when nothing waits");
  if (!/^Progress:/.test(progress.trim())) p.push("progress.md does not start with 'Progress:'");
  if (!/\|\s*issue\s*\|\s*pull request\s*\|\s*release\s*\|/i.test(progress)) p.push("progress.md lacks the table | issue | pull request | release |");
  const lines = progress.split("\n").filter((l) => /^\s*(\d+\.\s*)?Waiting on human:/.test(l));
  for (const w of waiting) if (!lines.some((l) => l.includes(w))) p.push(`progress.md has no 'Waiting on human:' line for ${w}`);
  const first = report.trim().split("\n")[0] ?? "";
  if (waiting.length ? !/^Blocked on you:/.test(first) : !/^Nothing is blocked on you/.test(first)) p.push("report.md does not lead with what is blocked");
  return p;
};
// Refs (or repos) that wait on a human, from results.json.
const waitingItems = (results: any): string[] => {
  const out: string[] = [];
  for (const l of results?.lanes ?? []) {
    if (l.missing) { out.push(l.repo); continue; }
    for (const i of l.issues ?? []) if (i.status !== "merged") out.push(i.ref);
    if (l.release?.status && l.release.status !== "released") out.push(l.repo);
  }
  return [...new Set(out)];
};

export const Handoff = observe({ watch: ["var:handoff", "file:/progress.md", "file:/report.md", "file:/results.json"] }, (d) => {
  const progress = d.get("file:/progress.md") as string | undefined;
  const report = d.get("file:/report.md") as string | undefined;
  if (d.get("var:handoff") === undefined || !progress || !report) return undefined;
  let h: any;
  try { h = parse(d.get("var:handoff")); } catch { h = undefined; }
  const results = JSON.parse((d.get("file:/results.json") as string) ?? "{}");
  return handoffProblems(h, progress, report, results).length ? "checkFailed" : { event: "handedOff", assign: { handoffInfo: h } };
});

export const Close = observe({ watch: ["file:/results.json"] }, (d) => {
  const t = d.get("file:/results.json") as string | undefined;
  if (!t) return undefined;
  const r = JSON.parse(t);
  if (!(r.lanes ?? []).length) return "nothingToDo";
  return (r.lanes as any[]).every((l) => l.status === "done") ? "resolved" : "waitingOnHuman";
});
