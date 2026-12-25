// SpecReview's triggers: the report's format check (three headings, every finding quotes the spec), bounded by visits.
import { observe } from "@statewalker/fsm.process/triggers";

const HEADINGS = [/^###\s*\(a\)/m, /^###\s*\(b\)/m, /^###\s*\(c\)/m];
const QUOTE = /"[^"]{3,}"|“[^”]{3,}”/;
const problemsOf = (text: string, count: unknown, worst: unknown) => {
  const out: string[] = [];
  HEADINGS.forEach((h, i) => { if (!h.test(text)) out.push(`the heading ### (${"abc"[i]}) is missing`); });
  const lines = text.split("\n").filter((l) => /^\s*[-*]\s/.test(l));
  for (const l of lines) if (!QUOTE.test(l)) out.push(`a finding does not quote the spec line in double quotes: ${l.trim().slice(0, 80)}`);
  if (Number(String(count).replace(/["'\s]/g, "")) !== lines.length) out.push(`findingCount must be the number of finding lines (${lines.length})`);
  if (!String(worst ?? "").trim()) out.push(`worst must name the worst finding, or none`);
  return out;
};

export const ReviewSpec = observe(
  { watch: ["file:/spec-review.md", "var:findingCount", "var:worst", "state:visit"] },
  (d) => {
    const problems = problemsOf(String(d.get("file:/spec-review.md") ?? ""), d.get("var:findingCount"), d.get("var:worst"));
    if (!problems.length) return "reviewed";
    const reason = `Check: ${problems.join("; ")}.`;
    return (d.get("state:visit") as number) >= 3 ? { event: "checkFailed", facts: { reason } } : { event: "retry", facts: { reason } };
  },
);

export const TimedOutSpec = observe({ watch: ["state:visit"] }, () => "failed");

export const PublishSpec = observe({ watch: ["var:published"] }, (d) => (d.get("var:published") ? "published" : undefined));
