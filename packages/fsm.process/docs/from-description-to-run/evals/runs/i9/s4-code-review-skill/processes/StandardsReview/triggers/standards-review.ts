// StandardsReview triggers: the report's brief is checked (at most 400 words, a count, a worst finding);
// a report that breaks it goes back to the agent, at most three tries in all.
import { observe } from "@statewalker/fsm.process/triggers";

const LIMIT = 400;

export const ReviewStandards = observe(
  { watch: ["file:/standards-review.md", "var:findings", "var:worst", "var:tries"] },
  (d) => {
    const text = d.get("file:/standards-review.md") as string | undefined;
    const rawFindings = d.get("var:findings");
    const worst = d.get("var:worst");
    if (text === undefined || rawFindings === undefined) return undefined;
    const tries = ((d.get("var:tries") as number | undefined) ?? 0) + 1;
    const words = text.split(/\s+/).filter(Boolean).length;
    const findings = Number(String(rawFindings).replace(/["'\s]/g, ""));
    const problems: string[] = [];
    if (words > LIMIT) problems.push(`the report is ${words} words, over the limit of ${LIMIT}`);
    if (!Number.isInteger(findings) || findings < 0) problems.push(`findings "${rawFindings}" is not a whole number`);
    if (typeof worst !== "string" || !worst.trim()) problems.push("worst is empty");
    if (!problems.length) return { event: "reviewed", assign: { tries } };
    const reason = problems.join("; ");
    return tries >= 3
      ? { event: "failed", facts: { reason }, assign: { tries } }
      : { event: "revise", facts: { reason }, assign: { tries } };
  },
);

export const PublishStandards = observe({ watch: ["var:published"] }, (d) => (d.get("var:published") ? "published" : undefined));
