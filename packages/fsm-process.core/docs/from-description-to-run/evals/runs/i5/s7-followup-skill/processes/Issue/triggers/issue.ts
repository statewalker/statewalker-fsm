import { observe } from "@statewalker/fsm-process.core/triggers";

type Job = { status: string; outcome?: { status: string; event?: string } };
const MERGED = "merged";
const WAITING = "waiting";

export const Work = observe({ watch: ["var:pr", "var:headSha"] }, (d) =>
  d.get("var:pr") && d.get("var:headSha") ? "handedBack" : undefined,
);

export const GatePr = observe({ watch: ["job:gate"] }, (d) =>
  (d.get("job:gate") as Job | undefined)?.status === "done" ? "gated" : undefined,
);

// The gate's record, read from the shared data by the handler: the cleared head is the one to merge.
export const ReadGate = observe({ watch: ["var:gateRecord"] }, (d) => {
  const rec = d.get("var:gateRecord") as { cleared?: boolean } | undefined;
  if (!rec) return undefined;
  return rec.cleared ? "pass" : "hold";
});

export const Merge = observe({ watch: ["var:mergeCommit"] }, (d) =>
  d.get("var:mergeCommit") ? { event: "merged", assign: { status: MERGED } } : undefined,
);

export const Waiting = observe({ watch: ["var:waitingSteps"] }, (d) =>
  d.get("var:waitingSteps") ? { event: "waiting", assign: { status: WAITING } } : undefined,
);

export const Done = observe({ watch: ["var:published", "var:status"] }, (d) => {
  if (!d.get("var:published")) return undefined;
  return d.get("var:status") === MERGED ? "merged" : "waitingOnHuman";
});
