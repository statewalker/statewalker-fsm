// Notes' triggers (a child gives its parent only how it ended; its result goes through the shared data).
import { observe } from "@statewalker/fsm.process/triggers";

export const Summarise = observe({ watch: ["file:/summary.md"] }, (d) =>
  String(d.get("file:/summary.md") ?? "").trim() ? "summarised" : undefined,
);
// timedOut is no failure: to fail the parent, route it to a leaf that returns `failed` at once (declared in its events).
export const TimedOut = observe({ watch: ["state:visit"] }, () => "failed");
export const Publish = observe({ watch: ["var:published"] }, (d) =>
  d.get("var:published") ? "published" : undefined,
);
