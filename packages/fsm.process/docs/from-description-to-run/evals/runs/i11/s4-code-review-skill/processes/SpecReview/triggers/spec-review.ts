// SpecReview's triggers. The check: the report has its three headings. Bounded: three tries.
import { observe } from "@statewalker/fsm.process/triggers";

const HEADINGS = ["### (a) Missing or partial", "### (b) Not asked for", "### (c) Implemented wrongly"];

export const SpecCheck = observe({ watch: ["file:/spec-review.md", "var:worstFinding", "var:checkTries"] }, (d) => {
  const tries = (d.get("var:checkTries") as number | undefined) ?? 0;
  const text = String(d.get("file:/spec-review.md") ?? "");
  const missing = HEADINGS.filter((h) => !text.split("\n").some((l) => l.trim().toLowerCase() === h.toLowerCase()));
  const problems: string[] = [];
  if (missing.length) problems.push(`spec-review.md lacks the heading ${missing.join(", ")}`);
  if (d.get("var:worstFinding") === undefined) problems.push("worstFinding is missing");
  if (problems.length) {
    if (tries >= 2) return { event: "checkFailed", assign: { checkProblem: problems.join("; ") } };
    return { event: "retry", assign: { checkTries: tries + 1 }, facts: { reason: problems.join("; ") } };
  }
  return "checked";
});

export const PublishSpec = observe({ watch: ["var:published"] }, (d) => (d.get("var:published") ? "published" : undefined));

export const SpecFailed = observe({ watch: ["state:visit"] }, () => "failed");
