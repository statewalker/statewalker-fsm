// StandardsReview's triggers: the report's form is checked (later steps paste it under ## Standards and count it).
import { observe } from "@statewalker/fsm.process/triggers";

const TAGS = ["hard", "judgement"];
const NONE = "none";

function findings(text: string): string[] {
  return text.split("\n").map((l) => l.trim()).filter((l) => l.startsWith("- "));
}

export const Review = observe({ watch: ["file:/report.md", "var:findingCount", "var:worst", "var:tries"] }, (d) => {
  const text = String(d.get("file:/report.md") ?? "");
  const problems: string[] = [];
  if (/^#{1,2}\s/m.test(text)) problems.push("report.md must hold no # or ## heading (it is pasted under ##)");
  const lines = findings(text);
  for (const line of lines) {
    const tag = /^- \[([a-z]+)\]/.exec(line)?.[1] ?? "";
    if (!TAGS.includes(tag)) { problems.push(`each finding starts with - [${TAGS.join("] or - [")}]: "${line.slice(0, 80)}"`); continue; }
    const smell = /possible [A-Z][a-z]+/.test(line);
    if (smell && tag !== "judgement") problems.push(`a baseline smell is always [judgement]: "${line.slice(0, 80)}"`);
  }
  const count = Number(String(d.get("var:findingCount") ?? "").replace(/["'\s]/g, ""));
  if (!Number.isInteger(count) || count !== lines.length) problems.push(`findingCount must be ${lines.length}, the number of finding lines, not "${d.get("var:findingCount")}"`);
  const worst = String(d.get("var:worst") ?? "").trim();
  if (!worst) problems.push("worst must name the worst finding, or none");
  else if (lines.length && worst.toLowerCase() === NONE) problems.push("worst is none but report.md has findings");
  if (!problems.length) return { event: "written", assign: { tries: 0 } };
  const tries = Number(d.get("var:tries") ?? 0) + 1;
  const reason = `Check: ${problems.join("; ")}.`;
  return tries >= 3 ? { event: "checkFailed", facts: { reason } } : { event: "revise", facts: { reason }, assign: { tries } };
});

// A check failing a third time must fail the parent: this leaf returns failed at once.
export const CheckFailed = observe({ watch: ["state:visit"] }, () => "failed");

export const Publish = observe({ watch: ["var:published"] }, (d) => (d.get("var:published") ? "published" : undefined));
