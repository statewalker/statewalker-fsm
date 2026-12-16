// Followup's triggers: the human's request, the collected lanes, the join over the lanes,
// the collated summaries, and the hand-off's end (by its Waiting on human list).
import { observe } from "@statewalker/fsm-process.core/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };
type Job = { status: string; outcome?: { status: string; event?: string } };

export const Name = observe({ watch: ["form:request"] }, (d) => {
  const r = d.get("form:request") as Request | undefined;
  if (r?.status === "declined") return "cancelled";
  return r?.status === "answered" && r.answer?.value ? { event: "named", assign: { request: r.answer.value } } : undefined;
});

export const Collect = observe({ watch: ["var:lanes", "var:setAside"] }, (d) => {
  const lanes = d.get("var:lanes") as { repo: string; issues: unknown[] }[] | undefined;
  const setAside = d.get("var:setAside") as unknown[] | undefined;
  if (!Array.isArray(lanes) || !Array.isArray(setAside)) return undefined;
  return lanes.some((l) => l.issues?.length) ? "collected" : "nothingOpen";
});

export const Lanes = observe({ watch: ["job:*", "var:pending"] }, (d) => {
  const keys = (d.get("var:pending") as string[] | undefined) ?? [];
  const jobs = keys.map((k) => d.get(`job:${k}`) as Job | undefined);
  return keys.length && jobs.every((j) => j?.status === "done") ? "lanesDone" : undefined;
});

export const Collate = observe({ watch: ["var:laneResults"] }, (d) => (Array.isArray(d.get("var:laneResults")) ? "collated" : undefined));

export const Handoff = observe({ watch: ["var:waitingList", "var:checkpoint", "file:/report.md"] }, (d) => {
  const list = d.get("var:waitingList") as unknown[] | undefined;
  if (!Array.isArray(list) || !d.get("var:checkpoint") || !d.get("file:/report.md")) return undefined;
  return list.length ? "waitingOnHuman" : "completed";
});
