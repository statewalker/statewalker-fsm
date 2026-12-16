// Followup's triggers. Collect's check sends the lanes back (bounded); every other agent check
// fails at once (an outside effect follows or happened, or another try cannot help).
import { observe } from "@statewalker/fsm.process/triggers";

type Issue = { ref: string; title?: string; kind?: string; buildsOn?: string[]; risk?: string; notes?: string };
type LaneSpec = { repo: string; layer: number; issues: Issue[] };
type Job = { status: string; outcome?: { status: string; event?: string } };
type LaneResult = {
  repo: string; layer: number; checkout: string; stopped?: boolean;
  issues: { ref: string; status: string; pr?: string; steps?: string; fixed?: unknown[]; filed?: string[] }[];
  version: { status: string; pr?: string; headSha?: string; packages?: { name: string; version: string; isNew?: boolean }[]; steps?: string };
};
type Release = { repo: string; status: string; versions?: string[]; steps?: string };

const parse = (v: unknown) => (typeof v === "string" && /^[\[{]/.test(v.trim()) ? JSON.parse(v) : v);
const id = (v: unknown) => String(v ?? "").replace(/["'`\s]/g, "");

// Problems with the lanes, as an array of texts (empty: the lanes are valid).
function laneProblems(lanes: LaneSpec[], setAside: { ref: string; reason?: string }[], found: string[]): string[] {
  const problems: string[] = [];
  const seen = new Map<string, number>();
  for (const lane of lanes) for (const i of lane.issues ?? []) seen.set(id(i.ref), (seen.get(id(i.ref)) ?? 0) + 1);
  for (const s of setAside) {
    if (!String(s.reason ?? "").trim()) problems.push(`${s.ref} is set aside without a reason`);
    seen.set(id(s.ref), (seen.get(id(s.ref)) ?? 0) + 1);
  }
  for (const ref of found) {
    const n = seen.get(id(ref)) ?? 0;
    if (n === 0) problems.push(`${ref} is in no lane and not set aside`);
    if (n > 1) problems.push(`${ref} sits in more than one place`);
  }
  for (const k of seen.keys()) if (!found.map(id).includes(k)) problems.push(`${k} is not among the issues found`);
  for (let i = 1; i < lanes.length; i++)
    if (Number(lanes[i].layer) < Number(lanes[i - 1].layer)) problems.push(`lane ${lanes[i].repo} (layer ${lanes[i].layer}) comes after a higher layer`);
  for (const lane of lanes) {
    const order = (lane.issues ?? []).map((i) => id(i.ref));
    (lane.issues ?? []).forEach((issue, pos) => {
      for (const dep of issue.buildsOn ?? []) {
        const at = order.indexOf(id(dep));
        if (at > pos) problems.push(`${issue.ref} builds on ${dep} but comes before it`);
        if (at === -1 && found.map(id).includes(id(dep)) && !setAside.some((s) => id(s.ref) === id(dep)))
          problems.push(`${issue.ref} builds on ${dep}, which is in another lane`);
      }
      const later = (lane.issues ?? []).slice(pos + 1);
      if (issue.kind === "feature" && later.some((o) => o.kind === "bug" && !(o.buildsOn ?? []).map(id).includes(id(issue.ref))))
        problems.push(`${issue.ref} is a feature placed before a bug in ${lane.repo}`);
    });
  }
  return problems;
}

export const Collect = observe(
  { watch: ["var:lanes", "var:setAside", "var:found", "var:rootTicket", "var:rootWayfinder", "var:collectTries"] },
  (d) => {
    const lanes = parse(d.get("var:lanes")) as LaneSpec[] | undefined;
    const setAside = (parse(d.get("var:setAside")) as { ref: string; reason?: string }[] | undefined) ?? [];
    const found = parse(d.get("var:found")) as string[] | undefined;
    if (!Array.isArray(lanes) || !Array.isArray(found)) return undefined;
    const tries = ((d.get("var:collectTries") as number | undefined) ?? 0) + 1;
    const problems = laneProblems(lanes, setAside, found);
    const rootTicket = id(d.get("var:rootTicket"));
    const rootWayfinder = d.get("var:rootWayfinder") === true || d.get("var:rootWayfinder") === "true";
    if (problems.length && tries >= 3)
      return { event: "checkFailed", facts: { reason: problems.join("; ") }, assign: { collectTries: tries, collectProblems: problems } };
    if (problems.length) return { event: "unordered", facts: { reason: problems.join("; ") }, assign: { collectTries: tries } };
    const kept = lanes.filter((l) => (l.issues ?? []).length > 0);
    const assign = { collectTries: 0, laneList: kept, setAsideList: setAside, rootRef: rootTicket, rootIsWayfinder: rootWayfinder };
    return kept.length ? { event: "collected", assign } : { event: "nothingToDo", assign };
  },
);

export const Prepare = observe({ watch: ["var:prepared", "var:laneList"] }, (d) => {
  const prepared = parse(d.get("var:prepared")) as { repo: string; checkout?: string; release?: unknown }[] | undefined;
  const lanes = (d.get("var:laneList") as LaneSpec[] | undefined) ?? [];
  if (!Array.isArray(prepared)) return undefined;
  const ok = lanes.every((l) => prepared.some((p) => id(p.repo) === id(l.repo) && p.checkout && p.release));
  return ok ? { event: "prepared", assign: { prepList: prepared } } : "failed";
});

export const Lanes = observe({ watch: ["job:*", "var:pending"] }, (d) => {
  const keys = (d.get("var:pending") as string[] | undefined) ?? [];
  const jobs = keys.map((k) => d.get(`job:${k}`) as Job | undefined);
  return keys.length && jobs.every((j) => j?.status === "done") ? "lanesDone" : undefined;
});

export const Gather = observe({ watch: ["var:laneResults"] }, (d) =>
  Array.isArray(d.get("var:laneResults")) ? "gathered" : undefined,
);

// The numbered Waiting-on-human list, from the lanes and the releases (an object per item).
function waitingItems(lanes: LaneSpec[] | LaneResult[], results: LaneResult[], releases: Record<string, Release>) {
  const items: { ref: string; what: string }[] = [];
  for (const lane of results) {
    for (const i of lane.issues) if (i.status === "waiting") items.push({ ref: i.ref, what: `PR #${i.pr} left open: ${i.steps}` });
    const notStarted = lane.issues.filter((i) => i.status === "notStarted").map((i) => i.ref);
    if (notStarted.length) items.push({ ref: lane.repo, what: `lane stopped: name a new branch to work ${notStarted.join(", ")}` });
    if (lane.version.status === "blocked") items.push({ ref: `${lane.repo} version PR #${lane.version.pr}`, what: lane.version.steps ?? "" });
  }
  for (const r of Object.values(releases))
    if (r.status !== "published") items.push({ ref: `${r.repo} release`, what: r.steps ?? r.status });
  void lanes;
  return items;
}

export const PickRelease = observe({ watch: ["var:laneResults", "var:releases", "var:relPos"] }, (d) => {
  const results = (d.get("var:laneResults") as LaneResult[] | undefined) ?? [];
  const releases = (d.get("var:releases") as Record<string, Release> | undefined) ?? {};
  const pos = (d.get("var:relPos") as number | undefined) ?? 0;
  const approved = results.filter((l) => l.version.status === "approved");
  if (pos < approved.length) {
    const l = approved[pos];
    return { event: "nextRelease", assign: { releaseTarget: { repo: l.repo, checkout: l.checkout, versionPr: l.version.pr, headSha: l.version.headSha, packages: l.version.packages }, relPos: pos } };
  }
  return { event: "releasesDone", assign: { waiting: waitingItems([], results, releases), releases } };
});

export const Publish = observe(
  { watch: ["var:releaseStatus", "var:versions", "var:releasedRepo", "file:/posted.md", "var:releaseTarget", "var:releases", "var:relPos"] },
  (d) => {
    const status = id(d.get("var:releaseStatus"));
    const target = d.get("var:releaseTarget") as { repo: string; packages?: { name: string; version: string; isNew?: boolean }[] } | undefined;
    const posted = (d.get("file:/posted.md") as string | undefined) ?? "";
    if (!status || !target) return undefined;
    const versions = ((parse(d.get("var:versions")) as string[] | undefined) ?? []).map(id);
    const releases = (d.get("var:releases") as Record<string, Release> | undefined) ?? {};
    const relPos = ((d.get("var:relPos") as number | undefined) ?? 0) + 1;
    if (id(d.get("var:releasedRepo")) !== id(target.repo)) return "failed";
    const pkgs = target.packages ?? [];
    const lines = posted.split("\n").filter((l) => l.includes("Waiting on human"));
    if (status === "published" && pkgs.every((p) => versions.includes(id(`${p.name}@${p.version}`))))
      return { event: "published", assign: { relPos, releases: { ...releases, [target.repo]: { repo: target.repo, status, versions } } } };
    if (status === "firstPublish" && pkgs.some((p) => p.isNew && lines.some((l) => l.includes(`first publish of ${p.name}`))))
      return { event: "firstPublishNeeded", assign: { relPos, releases: { ...releases, [target.repo]: { repo: target.repo, status, steps: lines.join(" ") } } } };
    if (status === "trustMissing" && /npm trust github/.test(posted) && /re-run the failed publish job/i.test(posted))
      return { event: "trustMissing", assign: { relPos, releases: { ...releases, [target.repo]: { repo: target.repo, status, steps: posted.split("\n").filter((l) => /npm trust github|re-run/i.test(l)).join(" ") } } } };
    return "failed";
  },
);

export const DraftHandoff = observe(
  { watch: ["file:/progress.md", "file:/handoff.md", "var:noteNeeded", "var:waiting", "var:laneResults", "var:setAsideList" ] },
  (d) => {
    const progress = d.get("file:/progress.md") as string | undefined;
    const note = d.get("var:noteNeeded");
    if (!progress || note === undefined) return undefined;
    const waiting = (d.get("var:waiting") as { ref: string }[] | undefined) ?? [];
    const results = (d.get("var:laneResults") as LaneResult[] | undefined) ?? [];
    const setAside = (d.get("var:setAsideList") as { ref: string }[] | undefined) ?? [];
    const rows = progress.split("\n").filter((l) => l.trim().startsWith("|"));
    const waitLines = progress.split("\n").filter((l) => /Waiting on human:/.test(l));
    const problems: string[] = [];
    if (!progress.trimStart().startsWith("Progress:")) problems.push("progress.md does not start with Progress:");
    for (const ref of [...results.flatMap((l) => l.issues.map((i) => i.ref)), ...setAside.map((s) => s.ref)])
      if (!rows.some((r) => r.includes(ref))) problems.push(`no table row names ${ref}`);
    for (const w of waiting) if (!waitLines.some((l) => l.includes(w.ref))) problems.push(`no Waiting on human: line names ${w.ref}`);
    const wantsNote = note === true || note === "true";
    if (wantsNote !== Boolean(d.get("file:/handoff.md"))) problems.push("noteNeeded does not match handoff.md");
    if (problems.length) return { event: "failed", facts: { reason: problems.join("; ") } };
    return { event: "drafted", assign: { noteWritten: wantsNote } };
  },
);

export const HasRoot = observe({ watch: ["var:rootRef"] }, (d) =>
  id(d.get("var:rootRef")) ? { event: "hasRoot", assign: { route: "hasRoot" } } : { event: "noRoot", assign: { route: "noRoot" } },
);

export const PostHandoff = observe(
  { watch: ["var:labelled", "file:/posted.md", "var:waiting", "var:rootIsWayfinder", "var:rootRef"] },
  (d) => {
    const labelled = id(d.get("var:labelled"));
    const posted = d.get("file:/posted.md") as string | undefined;
    if (!labelled || !posted) return undefined;
    const waiting = (d.get("var:waiting") as unknown[] | undefined) ?? [];
    const expected = !waiting.length ? "none" : d.get("var:rootIsWayfinder") ? "wayfinder-comment" : "ready-for-human";
    const ok = labelled === expected && posted.includes("Progress:") && posted.includes(String(d.get("var:rootRef")));
    return ok ? { event: "posted", assign: { labelResult: labelled } } : { event: "failed", facts: { reason: `labelled ${labelled}, expected ${expected}` } };
  },
);

export const Tell = observe({ watch: ["file:/report.md", "var:waiting"] }, (d) => {
  if (!d.get("file:/report.md")) return undefined;
  const waiting = (d.get("var:waiting") as unknown[] | undefined) ?? [];
  return waiting.length ? "waitingOnHuman" : "done";
});
