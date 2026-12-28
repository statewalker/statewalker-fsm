// Programme's triggers: children per item, one join by spawn key; results come back through the shared data.
import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { value?: any } };
// A job: status pending | done | failed (the spawn itself failed). A child that ended on `failed` is done with
// outcome.status "failed": a join or a missing list tests outcome.status.
type Job = { status: string; outcome?: { status: string; event?: string } };

export const Lineup = observe({ watch: ["form:talks"] }, (d) => {
  const r = d.get("form:talks") as Request | undefined;
  if (r?.status === "declined") return { event: "cancelled", assign: { status: "cancelled" } };
  if (r?.status !== "answered") return undefined;
  // A list is one string field, one item per line, split here: a schema takes no arrays.
  const items = String(r.answer?.value?.names ?? "")
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);
  return { event: "listed", assign: { items } };
});

// The join: this round's keys all done. A failed child never reaches it: `childFailed` (routed in the chart) comes first.
export const Summaries = observe({ watch: ["job:*", "var:pending"] }, (d) => {
  const keys = d.get("var:pending") as string[] | undefined; // this round's keys only
  const ended = (j?: Job) => j?.status === "done" && j.outcome?.status !== "failed";
  return keys?.every((k) => ended(d.get(`job:${k}`) as Job | undefined)) ? "summarised" : undefined;
});

export const Compose = observe({ watch: ["file:/programme.md"] }, (d) =>
  d.get("file:/programme.md") ? "composed" : undefined,
);
