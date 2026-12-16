// Followup's triggers: Collect checks the lanes (no issue twice, every set-aside has a reason) and
// sends them back at most twice; StartLanes joins the lanes by spawn key; Handoff checks report.md.
import { observe } from "@statewalker/fsm.process/triggers";

type Lane = { repo?: string; issues?: { ref?: string }[] };
type Job = { status: string; outcome?: { status: string; event?: string } };

const MAX_TRIES = 3;
const WAITING_HEAD = /^## Waiting on human/;
const norm = (ref: string) => {
  const url = /github\.com\/([^/]+)\/([^/]+)\/(?:issues|pull)\/(\d+)/.exec(ref);
  return (url ? `${url[1]}/${url[2]}#${url[3]}` : ref.trim()).toLowerCase();
};

export const Collect = observe(
  { watch: ["var:collectedRound", "var:round", "var:lanes", "var:setAside"] },
  (d) => {
    const round = (d.get("var:round") as number | undefined) ?? 1;
    if (d.get("var:collectedRound") !== round) return undefined;
    const lanes = (d.get("var:lanes") as Lane[] | undefined) ?? [];
    const setAside = (d.get("var:setAside") as { ref?: string; reason?: string }[] | undefined) ?? [];
    const seen = new Map<string, number>();
    for (const ref of [...lanes.flatMap((l) => (l.issues ?? []).map((i) => i.ref ?? "")), ...setAside.map((s) => s.ref ?? "")])
      seen.set(norm(ref), (seen.get(norm(ref)) ?? 0) + 1);
    const twice = [...seen].filter(([, n]) => n > 1).map(([ref]) => ref);
    const noReason = setAside.filter((s) => !s.reason).map((s) => s.ref);
    const emptyLane = lanes.filter((l) => !l.repo || !(l.issues ?? []).length).map((l) => l.repo ?? "?");
    if (twice.length || noReason.length || emptyLane.length) {
      const reason = [
        twice.length ? `These issues sit in more than one place: ${twice.join(", ")}. Each issue goes in exactly one lane or in setAside.` : "",
        noReason.length ? `These set-aside issues have no reason: ${noReason.join(", ")}.` : "",
        emptyLane.length ? `These lanes have no repo or no issue: ${emptyLane.join(", ")}.` : "",
      ].filter(Boolean).join(" ");
      if (round >= MAX_TRIES) return { event: "failed", facts: { reason } };
      return { event: "recollect", facts: { reason }, assign: { round: round + 1 } };
    }
    return lanes.length ? "collected" : "nothingToDo";
  },
);

export const StartLanes = observe({ watch: ["job:*", "var:laneKeys"] }, (d) => {
  const keys = (d.get("var:laneKeys") as string[] | undefined) ?? [];
  const jobs = keys.map((k) => d.get(`job:${k}`) as Job | undefined);
  return keys.length && jobs.every((j) => j?.status === "done") ? "lanesDone" : undefined;
});

export const Gather = observe({ watch: ["state:visit", "var:waitingTotal"] }, (d) =>
  typeof d.get("var:waitingTotal") === "number" ? "gathered" : undefined,
);

export const Handoff = observe(
  { watch: ["file:/report.md", "var:checkpoint", "var:waitingTotal"] },
  (d) => {
    const report = d.get("file:/report.md") as string | undefined;
    const checkpoint = d.get("var:checkpoint") as string | undefined;
    if (!report || !checkpoint) return undefined;
    if (!WAITING_HEAD.test(report.trimStart())) return "failed";
    return ((d.get("var:waitingTotal") as number | undefined) ?? 0) > 0 ? "waitingOnHuman" : "allMerged";
  },
);
