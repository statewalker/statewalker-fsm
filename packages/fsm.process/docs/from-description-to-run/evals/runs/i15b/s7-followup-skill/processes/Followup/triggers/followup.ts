import { observe } from "@statewalker/fsm.process/triggers";
import { expectedWaiting, norm, parsed, type LaneResult } from "../lib/waiting.ts";

type Request = { status: string; answer?: { value?: any; reason?: string } };
type Job = { status: string; outcome?: { status?: string; event?: string } };
type Issue = { ref: string; title?: string; kind?: string; notes?: string };
type LaneSpec = { repo: string; layer: number; issues: Issue[] };

const REF = /^[\w.-]+\/[\w.-]+#\d+$/;
const repoOf = (ref: string) => ref.split("#")[0];

function collectProblems(foundV: unknown, lanesV: unknown, asideV: unknown): string[] {
  const found = parsed(foundV), lanes = parsed(lanesV) as LaneSpec[], aside = parsed(asideV) as { ref: string; reason: string }[];
  const p: string[] = [];
  if (!Array.isArray(found) || !found.length) return ["found is not a non-empty list of owner/repo#n"];
  if (!Array.isArray(lanes)) return ["lanes is not a list"];
  if (!Array.isArray(aside)) return ["setAside is not a list"];
  const seen = new Map<string, number>();
  const mark = (ref: string) => seen.set(norm(ref), (seen.get(norm(ref)) ?? 0) + 1);
  const repos = new Set<string>();
  let layer = -Infinity;
  for (const lane of lanes) {
    if (repos.has(norm(lane.repo))) p.push(`${lane.repo} has two lanes`);
    repos.add(norm(lane.repo));
    if (typeof lane.layer !== "number" || lane.layer < layer) p.push(`${lane.repo} is out of layer order`);
    layer = Number(lane.layer);
    let featureSeen = false;
    for (const i of lane.issues ?? []) {
      mark(i.ref);
      if (norm(repoOf(i.ref)) !== norm(lane.repo)) p.push(`${i.ref} is not in ${lane.repo}`);
      if (i.kind !== "bug" && i.kind !== "feature") p.push(`${i.ref} has kind ${i.kind}, not bug or feature`);
      if (i.kind === "feature") featureSeen = true;
      if (i.kind === "bug" && featureSeen) p.push(`${i.ref} is a bug after a feature`);
    }
    if (!lane.issues?.length) p.push(`${lane.repo} has no issues`);
  }
  for (const a of aside) {
    mark(a.ref);
    if (!String(a.reason ?? "").trim()) p.push(`${a.ref} is set aside without a reason`);
  }
  for (const f of found) {
    if (!REF.test(String(f))) p.push(`${f} is not owner/repo#n`);
    const n = seen.get(norm(f)) ?? 0;
    if (n !== 1) p.push(`${f} sits ${n} times in lanes and setAside, not once`);
  }
  for (const k of seen.keys()) if (!found.some((f: string) => norm(f) === k)) p.push(`${k} is not in found`);
  return p;
}

export const Collect = observe(
  { watch: ["var:found", "var:lanes", "var:setAside", "var:collectTries"] },
  (d) => {
    const problems = collectProblems(d.get("var:found"), d.get("var:lanes"), d.get("var:setAside"));
    const tries = ((d.get("var:collectTries") as number | undefined) ?? 0) + 1;
    if (problems.length) {
      if (tries >= 3) return { event: "checkFailed", assign: { collectTries: tries } };
      return { event: "recollect", facts: { reason: `Check: ${problems.join("; ")}` }, assign: { collectTries: tries } };
    }
    const lanes = parsed(d.get("var:lanes")) as LaneSpec[];
    return { event: lanes.length ? "collected" : "none", assign: { collectTries: 0 } };
  },
);

export const Lanes = observe({ watch: ["job:*", "var:pending"] }, (d) => {
  const pending = (d.get("var:pending") as { key: string }[] | undefined) ?? [];
  return pending.length && pending.every((p) => (d.get(`job:${p.key}`) as Job | undefined)?.status === "done")
    ? "lanesOver"
    : undefined;
});

export const Sort = observe({ watch: ["var:results", "var:round"] }, (d) => {
  const results = d.get("var:results") as LaneResult[] | undefined;
  if (!Array.isArray(results)) return undefined;
  const round = d.get("var:round") as number;
  const blocked = results
    .filter((r) => r.round === round && r.held && r.rest.length)
    .map((r) => ({ repo: r.repo, branch: r.branch, rest: r.rest }));
  return blocked.length ? { event: "needsBranch", assign: { blocked } } : { event: "gathered", assign: { blocked: [] } };
});

export const AskBranch = observe({ watch: ["form:branches", "var:blocked"] }, (d) => {
  const r = d.get("form:branches") as Request | undefined;
  const blocked = (d.get("var:blocked") as { repo: string; branch: string; rest: string[] }[] | undefined) ?? [];
  if (r?.status === "declined")
    return { event: "noBranch", assign: { leftOver: blocked.flatMap((b) => b.rest), resume: [], note: "" } };
  const text = r?.status === "answered" ? String(r.answer?.value?.branches ?? "") : undefined;
  if (text === undefined) return undefined;
  const given = new Map<string, string>();
  for (const line of text.split(/[\n,]/)) {
    const [repo, branch] = line.split("=").map((s) => s?.trim());
    if (repo && branch) given.set(norm(repo), branch);
  }
  const missing = blocked.filter((b) => {
    const nb = given.get(norm(b.repo));
    return !nb || nb === b.branch;
  });
  if (missing.length)
    return {
      event: "unusable",
      assign: { note: `No new branch for ${missing.map((m) => `${m.repo} (not ${m.branch})`).join(", ")}: write owner/repo=branch per line.` },
    };
  return {
    event: "branchGiven",
    assign: { resume: blocked.map((b) => ({ repo: b.repo, branch: given.get(norm(b.repo)), issues: b.rest })), leftOver: [], note: "" },
  };
});

const text = (v: unknown) => (typeof v === "string" ? v : "");
const plain = (s: string) => s.replace(/[*_`]/g, "");

export const Handoff = observe(
  { watch: ["file:/report.md", "file:/progress.md", "var:waiting", "var:results", "var:leftOver", "var:setAside"] },
  (d) => {
    const report = plain(text(d.get("file:/report.md"))), progress = plain(text(d.get("file:/progress.md")));
    const waitingV = parsed(d.get("var:waiting"));
    if (!report || !progress || !Array.isArray(waitingV)) return undefined;
    const results = d.get("var:results") as LaneResult[] | undefined;
    const expected = expectedWaiting(results, d.get("var:leftOver") as string[] | undefined);
    const p: string[] = [];
    const waiting = waitingV as { ref: string; steps: string }[];
    for (const e of expected) {
      if (!waiting.some((w) => norm(w.ref) === norm(e) && String(w.steps ?? "").trim())) p.push(`waiting misses ${e} with its steps`);
      if (!progress.split("\n").some((l) => /^\s*-?\s*\d*\.?\s*Waiting on human:/.test(l) && norm(l).includes(norm(e)))) p.push(`progress.md has no Waiting on human line for ${e}`);
    }
    if (!/Progress:/.test(progress)) p.push("progress.md does not start the Progress comment");
    for (const r of results ?? []) for (const row of r.rows) {
      if (!norm(progress).includes(norm(row.issue))) p.push(`progress.md table misses ${row.issue}`);
      for (const f of row.filed ?? []) if (!norm(report).includes(norm(f))) p.push(`report.md misses filed ${f}`);
    }
    for (const a of (parsed(d.get("var:setAside")) as { ref: string }[] | undefined) ?? [])
      if (!norm(report).includes(norm(a.ref))) p.push(`report.md misses set-aside ${a.ref}`);
    const first = report.split("\n").find((l) => l.trim()) ?? "";
    if (expected.length && !/Waiting on human/i.test(first)) p.push("report.md does not lead with Waiting on human");
    if (p.length) return { event: "failed", facts: { reason: `Check: ${p.join("; ")}` } };
    return expected.length ? "waitingOnHuman" : "handedOff";
  },
);
