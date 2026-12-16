import { observe } from "@statewalker/fsm-process.core/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };
type Job = { status: string; outcome?: { status: string; event?: string } };

export const Scope = observe({ watch: ["form:scope"] }, (d) => {
  const r = d.get("form:scope") as Request | undefined;
  if (r?.status === "declined") return "cancelled";
  return r?.status === "answered" ? { event: "given", assign: { scope: r.answer?.value } } : undefined;
});

// The agent echoes the refs it collected for: only this visit's work counts.
export const Collect = observe(
  { watch: ["var:collectedFor", "var:lanes", "var:setAside", "var:problem", "var:scope"] },
  (d) => {
    const scope = d.get("var:scope") as { refs?: string } | undefined;
    if (d.get("var:collectedFor") !== scope?.refs) return undefined;
    const lanes = (d.get("var:lanes") as unknown[] | undefined) ?? [];
    const setAside = (d.get("var:setAside") as unknown[] | undefined) ?? [];
    if (lanes.length) return "collected";
    if (setAside.length) return "empty";
    const reason = (d.get("var:problem") as string | undefined) ?? "The scope names no issue the tracker holds.";
    return { event: "notFound", facts: { reason } };
  },
);

export const Prepare = observe({ watch: ["var:repos", "file:/prepare.md"] }, (d) =>
  d.get("var:repos") && d.get("file:/prepare.md") ? "prepared" : undefined,
);

export const Lanes = observe({ watch: ["job:*", "var:pending"] }, (d) => {
  const keys = (d.get("var:pending") as string[] | undefined) ?? [];
  const jobs = keys.map((k) => d.get(`job:${k}`) as Job | undefined);
  return keys.length && jobs.every((j) => j?.status === "done") ? "lanesDone" : undefined;
});

export const Gather = observe({ watch: ["file:/progress.json"] }, (d) =>
  d.get("file:/progress.json") ? "gathered" : undefined,
);

export const Handoff = observe({ watch: ["file:/report.md", "var:waitingOnHuman"] }, (d) =>
  d.get("file:/report.md") && d.get("var:waitingOnHuman") !== undefined ? "handedOff" : undefined,
);
