// StandardsReview triggers: the agent's report and counts, then the publish step.
import { observe } from "@statewalker/fsm-process.core/triggers";

export const StandardsCheck = observe({ watch: ["file:/report.md", "var:findings", "var:worst"] }, (d) =>
  d.get("file:/report.md") && d.get("var:findings") !== undefined && d.get("var:worst") ? "checked" : undefined,
);

export const PublishStandards = observe({ watch: ["var:published"] }, (d) => (d.get("var:published") ? "published" : undefined));
