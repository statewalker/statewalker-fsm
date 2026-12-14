// SpecReview triggers: the review is written (file, count, worst), then shared.
import { observe } from "@statewalker/fsm-process.core/triggers";

export const CheckSpec = observe({ watch: ["file:/spec-review.md", "var:count", "var:worst"] }, (d) =>
  d.get("file:/spec-review.md") && typeof d.get("var:count") === "number" && d.get("var:worst") ? "checked" : undefined,
);

export const PublishSpec = observe({ watch: ["var:published"] }, (d) => (d.get("var:published") ? "published" : undefined));
