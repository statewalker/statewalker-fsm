// SpecReview triggers. SpecCheck checks the report against its outcome (every section, at most 400 words,
// a count and a worst finding) and sends it back at most twice (a loop with no person: 3 tries).
import { observe } from "@statewalker/fsm.process/triggers";

const SECTIONS = ["### Missing or partial", "### Scope creep", "### Implemented wrong"];
const MAX_WORDS = 400;
const MAX_TRIES = 3;

export const SpecCheck = observe(
  { watch: ["var:reviewedAttempt", "var:attempt", "var:findingCount", "var:worst", "file:/report.md"] },
  (d) => {
    const attempt = (d.get("var:attempt") as number | undefined) ?? 1;
    if (d.get("var:reviewedAttempt") !== attempt) return undefined;
    const report = (d.get("file:/report.md") as string | undefined) ?? "";
    const count = d.get("var:findingCount");
    const problems: string[] = [];
    if (!report.trim()) problems.push("report.md is empty");
    const missing = SECTIONS.filter((s) => !report.split("\n").some((l) => l.trim() === s));
    if (missing.length) problems.push(`report.md has no ${missing.join(", ")} heading`);
    const words = report.split(/\s+/).filter(Boolean).length;
    if (words > MAX_WORDS) problems.push(`report.md has ${words} words, over the ${MAX_WORDS}-word limit`);
    if (!Number.isInteger(count) || (count as number) < 0) problems.push("findingCount is not a whole number");
    if (typeof d.get("var:worst") !== "string") problems.push("worst is not a sentence");
    if (!problems.length) return "reviewed";
    if (attempt >= MAX_TRIES) return "failed";
    return { event: "sentBack", facts: { reason: problems.join("; ") }, assign: { attempt: attempt + 1 } };
  },
);

export const SpecPublish = observe({ watch: ["var:published"] }, (d) => (d.get("var:published") ? "published" : undefined));
