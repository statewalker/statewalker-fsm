import { observe } from "@statewalker/fsm-process.core/triggers";

export const ReviewSpec = observe({ watch: ["file:/spec.md", "var:specFindings"] }, (d) =>
  d.get("file:/spec.md") && typeof d.get("var:specFindings") === "number" ? "specReviewed" : undefined,
);
export const PublishSpec = observe({ watch: ["var:specPath"] }, (d) =>
  d.get("var:specPath") ? "specPublished" : undefined,
);
