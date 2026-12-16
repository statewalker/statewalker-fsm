// SpecReview triggers: the agent's report is written, then given back to the parent.
import { observe } from "@statewalker/fsm-process.core/triggers";

export const CheckSpec = observe({ watch: ["var:findingCount", "var:worst", "file:/findings.md"] }, (d) =>
  d.get("var:findingCount") !== undefined && d.get("var:worst") && d.get("file:/findings.md") ? "checked" : undefined,
);

export const PublishSpec = observe({ watch: ["var:published"] }, (d) => (d.get("var:published") ? "published" : undefined));
