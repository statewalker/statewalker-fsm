import { observe } from "@statewalker/fsm-process.core/triggers";

export const ReviewStandards = observe({ watch: ["file:/standards.md", "var:standardsFindings"] }, (d) =>
  d.get("file:/standards.md") && typeof d.get("var:standardsFindings") === "number" ? "standardsReviewed" : undefined,
);
export const PublishStandards = observe({ watch: ["var:standardsPath"] }, (d) =>
  d.get("var:standardsPath") ? "standardsPublished" : undefined,
);
