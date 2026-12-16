// StandardsReview's triggers: the report must be under 400 words with a findings count and a worst
// finding (bounded: three tries, then failed); then the publish step ends the child.
import { observe } from "@statewalker/fsm.process/triggers";

const MAX_WORDS = 400;
const MAX_TRIES = 3;

export const CheckStandards = observe(
  { watch: ["file:/standards.md", "var:findings", "var:worst", "var:tries"] },
  (d) => {
    const report = (d.get("file:/standards.md") as string | undefined)?.trim() ?? "";
    const findings = d.get("var:findings");
    const worst = d.get("var:worst");
    const words = report.split(/\s+/).filter(Boolean).length;
    const problems = [
      !report ? "standards.md is empty" : "",
      words >= MAX_WORDS ? `standards.md has ${words} words; the brief allows under ${MAX_WORDS}` : "",
      !Number.isInteger(findings) || (findings as number) < 0 ? "findings is not a whole number" : "",
      typeof worst !== "string" || !worst.trim() ? "worst is not set" : "",
    ].filter(Boolean);
    if (!problems.length) return "reviewed";
    const tries = ((d.get("var:tries") as number | undefined) ?? 0) + 1;
    if (tries >= MAX_TRIES) return "failed";
    return { event: "tooLong", facts: { reason: `${problems.join("; ")}.` }, assign: { tries } };
  },
);

export const PublishStandards = observe({ watch: ["var:published"] }, (d) =>
  d.get("var:published") ? "published" : undefined,
);
