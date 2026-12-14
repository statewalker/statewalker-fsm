// Followup's triggers: the scope form (asked until it names something), the agents' outputs,
// the join over the lanes (by spawn key) and the handoff's decision.
import { observe } from "@statewalker/fsm-process.core/triggers";

type Request = { status: string; answer?: { action: string; value?: Record<string, any>; reason?: string } };
type Job = { status: string; outcome?: { status: string; event?: string } };
const NOTHING_NAMED = "Name a root ticket or at least one owner/repo#n reference.";

export const Scope = observe({ watch: ["form:scope"] }, (d) => {
  const r = d.get("form:scope") as Request | undefined;
  if (r?.status === "declined") return "cancelled";
  if (r?.status !== "answered") return undefined;
  const v = r.answer?.value ?? {};
  const rootTicket = String(v.rootTicket ?? "").trim();
  const refs = String(v.refs ?? "").trim();
  if (!rootTicket && !refs) return { event: "unusable", facts: { reason: NOTHING_NAMED } };
  return { event: "submitted", assign: { scope: { rootTicket, refs } } };
});

export const Collect = observe({ watch: ["var:lanes", "var:setAside", "file:/collect.md"] }, (d) => {
  const lanes = d.get("var:lanes") as unknown[] | undefined;
  if (!Array.isArray(lanes) || !d.get("file:/collect.md")) return undefined;
  return lanes.length ? "collected" : "nothingToDo";
});

export const Prepare = observe({ watch: ["var:prepared"] }, (d) =>
  Array.isArray(d.get("var:prepared")) ? "prepared" : undefined,
);

export const Lanes = observe({ watch: ["job:*", "var:pending"] }, (d) => {
  const keys = (d.get("var:pending") as string[] | undefined) ?? [];
  const jobs = keys.map((k) => d.get(`job:${k}`) as Job | undefined);
  return keys.length && jobs.every((j) => j?.status === "done") ? "lanesDone" : undefined;
});

export const Collate = observe({ watch: ["var:results", "file:/results.json"] }, (d) =>
  Array.isArray(d.get("var:results")) && d.get("file:/results.json") ? "collated" : undefined,
);

export const Handoff = observe({ watch: ["var:waiting", "file:/report.md"] }, (d) => {
  const waiting = d.get("var:waiting") as number | undefined;
  if (typeof waiting !== "number" || !d.get("file:/report.md")) return undefined;
  return waiting > 0 ? "waitingOnHuman" : "handedOff";
});
