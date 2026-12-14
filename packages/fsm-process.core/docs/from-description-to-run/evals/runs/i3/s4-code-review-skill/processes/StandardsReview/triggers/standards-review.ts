// StandardsReview triggers: the agent's report is written, then given back to the parent.
import { observe } from "@statewalker/fsm-process.core/triggers";

export const CheckStandards = observe({ watch: ["var:findingCount", "var:worst", "file:/findings.md"] }, (d) =>
  d.get("var:findingCount") !== undefined && d.get("var:worst") && d.get("file:/findings.md") ? "checked" : undefined,
);

export const PublishStandards = observe({ watch: ["var:published"] }, (d) => (d.get("var:published") ? "published" : undefined));
