import { observe } from "@statewalker/fsm.process/triggers";

type Issue = { ref: string; title?: string; kind?: string; notes?: string };
type LaneDef = { repo: string; layer: number; issues: Issue[] };
type Job = { status: string; outcome?: { status: string; event?: string } };
type Waiting = { ref: string; steps: string };
type Summary = { waiting: Waiting[] };

// Collect: every issue in exactly one ordered lane, or set aside with a reason.
export const Collect = observe(
  { watch: ["var:lanes", "var:setAside", "var:collectTries"] },
  (d) => {
    const lanes = d.get("var:lanes") as LaneDef[] | undefined;
    const setAside = (d.get("var:setAside") as { ref: string; reason?: string }[] | undefined) ?? [];
    const problems: string[] = [];
    if (!Array.isArray(lanes)) problems.push("lanes is not a list");
    const seen = new Set<string>();
    const repos = new Set<string>();
    let layer = -Infinity;
    for (const lane of Array.isArray(lanes) ? lanes : []) {
      if (repos.has(lane.repo)) problems.push(`${lane.repo} has two lanes`);
      repos.add(lane.repo);
      if (!(lane.layer >= layer)) problems.push(`${lane.repo} (layer ${lane.layer}) comes after a higher layer`);
      layer = lane.layer;
      if (!lane.issues?.length) problems.push(`${lane.repo} has an empty lane`);
      for (const issue of lane.issues ?? []) {
        if (seen.has(issue.ref)) problems.push(`${issue.ref} sits in two places`);
        seen.add(issue.ref);
        if (!issue.ref.startsWith(`${lane.repo}#`)) problems.push(`${issue.ref} sits in the lane of ${lane.repo}`);
      }
    }
    for (const s of Array.isArray(setAside) ? setAside : []) {
      if (seen.has(s.ref)) problems.push(`${s.ref} is both in a lane and set aside`);
      seen.add(s.ref);
      if (!s.reason?.trim()) problems.push(`${s.ref} is set aside without a reason`);
    }
    if (problems.length) {
      const tries = ((d.get("var:collectTries") as number | undefined) ?? 0) + 1;
      if (tries >= 3) return "failed";
      return { event: "unordered", facts: { reason: problems.join("; ") }, assign: { collectTries: tries } };
    }
    return (lanes as LaneDef[]).length ? "collected" : "allSetAside";
  },
);

// Prepare: every lane's repository has a checkout and release mechanics.
export const Prepare = observe({ watch: ["var:repos", "var:lanes"] }, (d) => {
  const lanes = (d.get("var:lanes") as LaneDef[] | undefined) ?? [];
  const repos = (d.get("var:repos") as Record<string, { checkout?: string; release?: object }> | undefined) ?? {};
  const ok = lanes.every((l) => repos[l.repo]?.checkout && repos[l.repo]?.release);
  return ok ? "prepared" : "failed";
});

// Lanes: join over this round's lanes, by spawn key.
export const Lanes = observe({ watch: ["job:*", "var:laneKeys"] }, (d) => {
  const keys = (d.get("var:laneKeys") as string[] | undefined) ?? [];
  const jobs = keys.map((k) => d.get(`job:${k}`) as Job | undefined);
  return keys.length && jobs.every((j) => j?.status === "done") ? "lanesDone" : undefined;
});

export const Gather = observe({ watch: ["var:summary"] }, (d) => (d.get("var:summary") ? "gathered" : undefined));

// Checkpoint: a Progress: line and one Waiting on human: line per waiting item; noteNeeded judged.
export const Checkpoint = observe(
  { watch: ["file:/progress.md", "var:summary", "var:noteNeeded"] },
  (d) => {
    const text = (d.get("file:/progress.md") as string | undefined) ?? "";
    const waiting = (d.get("var:summary") as Summary | undefined)?.waiting ?? [];
    const lines = text.split("\n");
    const progress = lines.some((l) => l.trim().startsWith("Progress:"));
    const every = waiting.every((w) => lines.some((l) => l.includes("Waiting on human:") && l.includes(w.ref)));
    const judged = typeof d.get("var:noteNeeded") === "boolean";
    return progress && every && judged ? "checkpointed" : "failed";
  },
);

export const NoteChoice = observe({ watch: ["var:noteNeeded"] }, (d) =>
  d.get("var:noteNeeded") === true
    ? { event: "noteNeeded", assign: { noteRoute: "note" } }
    : { event: "noNote", assign: { noteRoute: "none" } },
);

// WriteNote: the four parts of the note, the numbered waiting list, a path under handoffs/.
export const WriteNote = observe(
  { watch: ["file:/handoff.md", "var:notePath", "var:summary"] },
  (d) => {
    const text = (d.get("file:/handoff.md") as string | undefined) ?? "";
    const waiting = (d.get("var:summary") as Summary | undefined)?.waiting ?? [];
    const notePath = (d.get("var:notePath") as string | undefined) ?? "";
    const parts = ["| Issue", "## Gate findings fixed", "## Issues filed", "## Waiting on human"].every((p) => text.includes(p));
    const numbered = waiting.every((w, i) => new RegExp(`^${i + 1}\\. .*${w.ref.replace(/[#/]/g, "\\$&")}`, "m").test(text));
    return parts && numbered && notePath.includes("handoffs/") ? "noted" : "failed";
  },
);

export const MarkChoice = observe({ watch: ["var:summary"] }, (d) =>
  ((d.get("var:summary") as Summary | undefined)?.waiting ?? []).length
    ? { event: "waiting", assign: { markRoute: "mark" } }
    : { event: "clear", assign: { markRoute: "clear" } },
);

export const MarkTicket = observe({ watch: ["var:marked"] }, (d) => {
  const m = d.get("var:marked");
  return m === "label" || m === "comment" ? "marked" : "failed";
});

export const Report = observe({ watch: ["file:/report.md", "var:reported"] }, (d) => {
  const n = d.get("var:reported") as number | undefined;
  if (!d.get("file:/report.md") || n === undefined) return undefined;
  return n > 0 ? "waitingOnHuman" : "resolved";
});
