// StandardsReview triggers: the review is written (file, count, worst), then shared.
import { observe } from "@statewalker/fsm-process.core/triggers";

export const CheckStandards = observe({ watch: ["file:/standards.md", "var:count", "var:worst"] }, (d) =>
  d.get("file:/standards.md") && typeof d.get("var:count") === "number" && d.get("var:worst") ? "checked" : undefined,
);

export const PublishStandards = observe({ watch: ["var:published"] }, (d) => (d.get("var:published") ? "published" : undefined));
