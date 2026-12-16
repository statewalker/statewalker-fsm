// SpecReview's triggers: the agent's report, then its copy in the shared data.
import { observe } from "@statewalker/fsm-process.core/triggers";

export const SpecCheck = observe({ watch: ["file:/report.md", "var:findings"] }, (d) =>
  d.get("file:/report.md") !== undefined && d.get("var:findings") !== undefined ? "checked" : undefined,
);

export const SpecPublish = observe({ watch: ["var:published"] }, (d) => (d.get("var:published") ? "published" : undefined));
