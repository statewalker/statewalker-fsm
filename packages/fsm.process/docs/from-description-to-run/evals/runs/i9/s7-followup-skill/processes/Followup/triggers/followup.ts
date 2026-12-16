// Followup's triggers. Collect, Handoff: checks on an agent's output that send the work back
// (bounded: three tries). Prepare, Release, Post: checks on steps with an outside effect, failing at once.
import { observe } from "@statewalker/fsm.process/triggers";

type Job = { status: string; outcome?: { status?: string; event?: string } };
type Issue = { ref: string; number: number; kind: string; buildsOn?: string[] };
type Lane = { repo: string; layer: number; issues: Issue[] };
type Item = { ref: string; pr?: number; steps?: string };

const parse = (v: unknown): any => {
  if (typeof v !== "string") return v;
  try {
    return JSON.parse(v);
  } catch {
    return v;
  }
};
const list = (v: unknown): any[] => {
  const p = parse(v);
  return Array.isArray(p) ? p : [];
};
const norm = (v: unknown) => String(v ?? "").replace(/["'\s]/g, "");
const REF = /[\w.-]+\/[\w.-]+#\d+/g;

/** What breaks "every issue sits in exactly one ordered lane, or is set aside with a stated reason". */
function collectProblem(request: string, root: string, lanes: Lane[], setAside: Item[]) {
  const seen = new Map<string, number>();
  for (const lane of lanes) {
    for (const i of lane.issues ?? []) seen.set(norm(i.ref), (seen.get(norm(i.ref)) ?? 0) + 1);
    for (const i of lane.issues ?? [])
      if (!norm(i.ref).startsWith(`${lane.repo}#`)) return `${i.ref} sits in the lane of ${lane.repo}`;
  }
  for (const s of setAside) {
    seen.set(norm(s.ref), (seen.get(norm(s.ref)) ?? 0) + 1);
    if (!String(s.reason ?? "").trim()) return `${s.ref} is set aside without a reason`;
  }
  for (const [ref, n] of seen) if (n > 1) return `${ref} appears ${n} times across the lanes and the set-aside list`;
  for (const ref of request.match(REF) ?? [])
    if (norm(ref) !== norm(root) && !seen.has(norm(ref))) return `${ref} is in neither a lane nor the set-aside list`;
  for (let k = 1; k < lanes.length; k++)
    if (Number(lanes[k].layer) < Number(lanes[k - 1].layer))
      return `the lane of ${lanes[k].repo} (layer ${lanes[k].layer}) comes before ${lanes[k - 1].repo} (layer ${lanes[k - 1].layer})`;
  for (const lane of lanes) {
    const issues = lane.issues ?? [];
    for (let a = 0; a < issues.length; a++)
      for (let b = a + 1; b < issues.length; b++)
        if ((issues[a].buildsOn ?? []).map(norm).includes(norm(issues[b].ref)))
          return `${issues[a].ref} comes before ${issues[b].ref}, which it builds on`;
    for (let k = 1; k < issues.length; k++) {
      const [a, b] = [issues[k - 1], issues[k]];
      if ((b.buildsOn ?? []).map(norm).includes(norm(a.ref))) continue;
      const rank = (i: Issue) => (i.kind === "bug" ? 0 : 1);
      if (rank(a) > rank(b)) return `feature ${a.ref} comes before bug ${b.ref}`;
      if (rank(a) === rank(b) && Number(a.number) > Number(b.number))
        return `${a.ref} comes before ${b.ref} of the same kind and a lower number`;
    }
  }
  return undefined;
}

export const Collect = observe(
  { watch: ["var:lanes", "var:setAside", "var:rootTicket", "var:rootKind", "var:request", "var:collectTries"] },
  (d) => {
    const raw = d.get("var:lanes");
    if (raw === undefined || d.get("var:setAside") === undefined) return undefined;
    const lanes = list(raw) as Lane[];
    const setAside = list(d.get("var:setAside")) as Item[];
    const root = norm(d.get("var:rootTicket"));
    const problem = Array.isArray(parse(raw))
      ? collectProblem(String(d.get("var:request") ?? ""), root, lanes, setAside)
      : "lanes is not a list";
    const tries = (d.get("var:collectTries") as number | undefined) ?? 0;
    if (problem) {
      if (tries >= 2) return "failed";
      return { event: "retry", facts: { reason: problem }, assign: { collectTries: tries + 1 } };
    }
    return lanes.some((l) => (l.issues ?? []).length > 0) ? "collected" : "nothingToDo";
  },
);

export const Prepare = observe({ watch: ["var:repos", "var:lanes"] }, (d) => {
  const raw = d.get("var:repos");
  if (raw === undefined) return undefined;
  const repos = list(raw) as { repo: string; checkout?: string; release?: string }[];
  const lanes = list(d.get("var:lanes")) as Lane[];
  const ok = lanes.every((l) => {
    const r = repos.find((x) => norm(x.repo) === norm(l.repo));
    return r && String(r.checkout ?? "").trim() && String(r.release ?? "").trim();
  });
  return ok ? "prepared" : "failed";
});

export const Lanes = observe({ watch: ["job:*", "var:laneKeys"] }, (d) => {
  const keys = (d.get("var:laneKeys") as string[] | undefined) ?? [];
  const jobs = keys.map((k) => d.get(`job:${k}`) as Job | undefined);
  return keys.length && jobs.every((j) => j?.status === "done") ? "lanesDone" : undefined;
});

export const Gather = observe({ watch: ["var:results", "var:releaseQueue"] }, (d) =>
  Array.isArray(d.get("var:results")) && Array.isArray(d.get("var:releaseQueue"))
    ? { event: "gathered", assign: { repoPos: 0 } }
    : undefined,
);

export const PickRepo = observe({ watch: ["var:releaseQueue", "var:repoPos"] }, (d) => {
  const queue = list(d.get("var:releaseQueue"));
  const pos = (d.get("var:repoPos") as number | undefined) ?? 0;
  return pos < queue.length ? { event: "next", assign: { currentRepo: queue[pos] } } : "done";
});

export const Release = observe(
  { watch: ["var:releaseResult", "var:currentRepo", "var:releases", "var:waiting", "var:repoPos"] },
  (d) => {
    const r = parse(d.get("var:releaseResult")) as
      | { status?: string; versions?: unknown; comment?: string; steps?: string; recordPosted?: unknown }
      | undefined;
    if (!r) return undefined;
    const cur = d.get("var:currentRepo") as { repo: string; pr?: number };
    const releases = list(d.get("var:releases")).filter((x) => x.repo !== cur.repo);
    const waiting = list(d.get("var:waiting"));
    const pos = ((d.get("var:repoPos") as number | undefined) ?? 0) + 1;
    const status = norm(r.status);
    const comment = String(r.comment ?? "");
    const versions = list(r.versions).map(String).filter((v) => /@\d+\.\d+\.\d+/.test(v));
    const held = (steps: string) => [
      ...waiting.filter((w) => w.ref !== `${cur.repo} version PR`),
      { ref: `${cur.repo} version PR`, pr: cur.pr, steps },
    ];
    const recorded = r.recordPosted === true || r.recordPosted === "true";
    if (status === "released" && versions.length && recorded)
      return { event: "released", assign: { releases: [...releases, { repo: cur.repo, status, versions }], repoPos: pos } };
    if (status === "firstPublish" && /Waiting on human: first publish of \S+/.test(comment))
      return {
        event: "firstPublish",
        assign: {
          releases: [...releases, { repo: cur.repo, status, comment }],
          waiting: held(r.steps || comment),
          repoPos: pos,
        },
      };
    if (status === "trustMissing" && recorded && /npm trust github/.test(comment) && /re-run the failed publish job/i.test(comment))
      return {
        event: "trustMissing",
        assign: {
          releases: [...releases, { repo: cur.repo, status, comment }],
          waiting: held(r.steps || comment),
          repoPos: pos,
        },
      };
    return "failed";
  },
);

export const ReleaseStuck = observe({ watch: ["var:releases", "var:currentRepo", "var:repoPos"] }, (d) => {
  const cur = d.get("var:currentRepo") as { repo: string };
  const done = list(d.get("var:releases")).some((x) => x.repo === cur.repo && x.status === "stuck");
  return done ? { event: "recorded", assign: { repoPos: ((d.get("var:repoPos") as number) ?? 0) + 1 } } : undefined;
});

/** What the drafts miss of what the source requires of the checkpoint and the report. */
function handoffProblem(
  progress: string,
  report: string,
  hasNote: boolean,
  action: string,
  noteNeeded: boolean,
  results: any[],
  releases: any[],
  waiting: Item[],
  kind: string,
) {
  if (!progress.trim().startsWith("Progress:")) return "progress.md does not start with `Progress:`";
  const rows = progress.split("\n").filter((l) => l.trim().startsWith("|"));
  for (const r of results)
    if (!rows.some((l) => l.includes(r.ref))) return `the table has no row for ${r.ref}`;
  for (const rel of releases) if (!progress.includes(rel.repo)) return `progress.md does not give the release of ${rel.repo}`;
  for (const r of results)
    for (const f of r.findingsFixed ?? [])
      if (!progress.includes(f.id)) return `progress.md does not list the fixed finding ${f.id} of ${r.ref}`;
  for (const r of results)
    for (const f of r.filed ?? []) if (!progress.includes(f)) return `progress.md does not list the filed issue ${f}`;
  const lines = progress.split("\n");
  for (const w of waiting)
    if (!lines.some((l) => /Waiting on human:/.test(l) && l.includes(w.ref)))
      return `progress.md has no \`Waiting on human:\` line for ${w.ref}`;
  if (waiting.length && lines.filter((l) => /^\s*\d+\.\s/.test(l)).length < waiting.length)
    return "the Waiting on human list is not numbered";
  const first = report.split("\n").find((l) => l.trim()) ?? "";
  if (waiting.length && !/waiting on human|blocked/i.test(first))
    return "report.md does not lead with what is blocked on the human";
  for (const w of waiting) if (!report.includes(w.ref)) return `report.md does not name ${w.ref}`;
  const expected = !waiting.length || kind === "none" ? "none" : kind === "wayfinder" ? "comment" : "label";
  if (action !== expected)
    return `labelAction is ${action || "empty"}, but a ${kind} root ticket with ${waiting.length} item(s) waiting takes ${expected}`;
  if (noteNeeded && !hasNote) return "noteNeeded is true but handoff.md is missing";
  return undefined;
}

export const Handoff = observe(
  {
    watch: [
      "file:/progress.md",
      "file:/report.md",
      "file:/handoff.md",
      "var:labelAction",
      "var:noteNeeded",
      "var:results",
      "var:releases",
      "var:waiting",
      "var:rootKind",
      "var:handoffTries",
    ],
  },
  (d) => {
    const progress = d.get("file:/progress.md") as string | undefined;
    const report = d.get("file:/report.md") as string | undefined;
    if (progress === undefined || report === undefined || d.get("var:labelAction") === undefined) return undefined;
    const noteNeeded = parse(d.get("var:noteNeeded")) === true;
    const problem = handoffProblem(
      progress,
      report,
      Boolean(d.get("file:/handoff.md")),
      norm(d.get("var:labelAction")).toLowerCase(),
      noteNeeded,
      list(d.get("var:results")),
      list(d.get("var:releases")),
      list(d.get("var:waiting")),
      String(d.get("var:rootKind") ?? "none").toLowerCase(),
    );
    const tries = (d.get("var:handoffTries") as number | undefined) ?? 0;
    if (problem) {
      if (tries >= 2) return "failed";
      return { event: "redraft", facts: { reason: problem }, assign: { handoffTries: tries + 1 } };
    }
    return "drafted";
  },
);

export const Post = observe(
  { watch: ["var:posted", "var:rootTicket", "var:labelAction", "var:waiting", "var:noteNeeded"] },
  (d) => {
    const raw = d.get("var:posted");
    if (raw === undefined) return undefined;
    const ops = list(raw).map(String);
    const root = norm(d.get("var:rootTicket"));
    const waiting = list(d.get("var:waiting")) as Item[];
    const action = norm(d.get("var:labelAction")).toLowerCase();
    const has = (...parts: string[]) => ops.some((o) => parts.every((p) => o.includes(p)));
    const ok =
      (root === "none" || has(root, "Progress")) &&
      waiting.every((w) => has(w.ref, "Waiting on human")) &&
      (action !== "label" || has(root, "ready-for-human")) &&
      (action !== "comment" || has(root, "Waiting on human")) &&
      (parse(d.get("var:noteNeeded")) !== true || has(root, "note"));
    if (!ok) return "failed";
    return waiting.length ? "waitingOnHuman" : "allDone";
  },
);
