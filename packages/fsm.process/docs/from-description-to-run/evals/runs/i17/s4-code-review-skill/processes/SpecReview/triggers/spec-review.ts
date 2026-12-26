// SpecReview's triggers. Each finding quotes a spec line in double quotes; the check holds the quote against the spec.
import { observe } from "@statewalker/fsm.process/triggers";

const NONE = "No findings.";
const flat = (s: unknown) => String(s ?? "").replace(/[`*_#]/g, "").replace(/^\s*-\s*/gm, "").replace(/\s+/g, " ").trim().toLowerCase();

function problemsOf(text: string, worst: string, spec: string): string[] {
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  const p: string[] = [];
  if (!lines.length) return ["findings.md is empty: write the findings, or the single line No findings."];
  if (lines.length === 1 && flat(lines[0]) === flat(NONE)) return flat(worst) === "none" ? [] : ["worst must be none when there are no findings"];
  for (const l of lines) {
    const m = /^- (missing|unasked|wrong): "([^"]+)"/.exec(l);
    if (!m) { p.push(`line "${l.slice(0, 60)}" must start with "- missing: ", "- unasked: " or "- wrong: " and the spec line in double quotes`); continue; }
    if (!flat(spec).includes(flat(m[2]))) p.push(`"${m[2]}" is not a line of the spec`);
  }
  if (!lines.some((l) => flat(l) === flat(worst))) p.push("worst must copy one line of findings.md exactly");
  return p;
}

export const Review = observe({ watch: ["file:/findings.md", "var:worst", "var:spec", "var:tries"] }, (d) => {
  const problems = problemsOf(String(d.get("file:/findings.md") ?? ""), String(d.get("var:worst") ?? ""), String(d.get("var:spec") ?? ""));
  if (!problems.length) return { event: "reviewed", assign: { tries: 0 } };
  const tries = Number(d.get("var:tries") ?? 0) + 1;
  const reason = `Check: ${problems.join("; ")}.`;
  return tries >= 3 ? { event: "checkFailed", facts: { reason } } : { event: "revise", facts: { reason }, assign: { tries } };
});

export const GiveUp = observe({ watch: ["state:visit"] }, () => "failed");
export const Publish = observe({ watch: ["var:published"] }, (d) => (d.get("var:published") ? "published" : undefined));
