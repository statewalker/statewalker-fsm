// StandardsReview triggers: the report and its counts are written; then they are in the shared data.
import { observe } from "@statewalker/fsm-process.core/triggers";

export const StandardsCheck = observe({ watch: ["file:/review.md", "var:findingCount", "var:worst"] }, (d) =>
  d.get("file:/review.md") && typeof d.get("var:findingCount") === "number" && d.get("var:worst")
    ? "checked"
    : undefined,
);

export const PublishStandards = observe({ watch: ["var:published"] }, (d) => (d.get("var:published") ? "published" : undefined));
