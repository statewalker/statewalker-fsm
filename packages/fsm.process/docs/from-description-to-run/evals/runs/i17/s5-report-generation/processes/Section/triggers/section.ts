// Section's triggers: a writer's draft checked for form, a reviewer's verdict, two rounds of fixes, then as is.
import { observe } from "@statewalker/fsm.process/triggers";

const VERDICTS = ["accept", "fix"];
const FIX = "fix";
const ROUNDS = 2; // "after two rounds of fixes the section is accepted as it is"
const flat = (s: unknown) => String(s ?? "").replace(/\s+/g, " ").trim();

// Non-empty, no # or ## heading (pasted under the section's ## heading), and changed after a reviewer's fix.
export const Draft = observe({ watch: ["file:/section.md", "var:draftTries", "var:lastDraft", "var:verdict"] }, (d) => {
  const text = String(d.get("file:/section.md") ?? "");
  const problems: string[] = [];
  if (!text.trim()) problems.push("section.md is empty");
  else if (/^#{1,2}\s/m.test(text)) problems.push("section.md has a # or ## heading (the report adds the section's heading; use ### at most)");
  const afterFix = flat(d.get("var:verdict")).toLowerCase() === FIX;
  if (text.trim() && afterFix && flat(text) === flat(d.get("var:lastDraft"))) problems.push("section.md is unchanged after the reviewer's fixes");
  // On the event sending new work to the reviewer, clear the reviewer's outputs so a silent reviewer fails rather than repeats.
  if (!problems.length) return { event: "drafted", assign: { draftTries: 0, lastDraft: text, verdict: undefined } };
  const tries = Number(d.get("var:draftTries") ?? 0) + 1;
  const reason = `Check: ${problems.join("; ")}.`;
  return tries >= 3 ? { event: "checkFailed", facts: { reason } } : { event: "revise", facts: { reason }, assign: { draftTries: tries } };
});

// accept, or fix with notes; past two rounds of fixes a fix keeps its notes and the section goes on as is.
export const Review = observe({ watch: ["var:verdict", "var:notes", "var:rounds", "var:reviewTries"] }, (d) => {
  const verdict = String(d.get("var:verdict") ?? "").replace(/["'\s.]/g, "").toLowerCase();
  const notes = String(d.get("var:notes") ?? "")
    .split("\n")
    .map((l) => l.replace(/^\s*([-*]|\d+[.)])\s*/, "").trim())
    .filter(Boolean);
  const problems: string[] = [];
  if (!VERDICTS.includes(verdict)) problems.push(`verdict must be accept or fix, not "${verdict}"`);
  else if (verdict === FIX && !notes.length) problems.push("a fix verdict needs notes, one per line");
  if (!problems.length) {
    if (verdict !== FIX) return { event: "accepted", assign: { keptNotes: "", reviewTries: 0 } };
    const rounds = Number(d.get("var:rounds") ?? 0);
    if (rounds >= ROUNDS) return { event: "acceptedAsIs", assign: { keptNotes: notes.join("\n"), reviewTries: 0 } };
    return { event: "fix", facts: { reason: `Reviewer: ${notes.join("; ")}` }, assign: { rounds: rounds + 1, reviewTries: 0 } };
  }
  const tries = Number(d.get("var:reviewTries") ?? 0) + 1;
  const reason = `Check: ${problems.join("; ")}.`;
  return tries >= 3 ? { event: "checkFailed", facts: { reason } } : { event: "revise", facts: { reason }, assign: { reviewTries: tries } };
});

// A child whose check failed at its bound must fail its parent.
export const Abort = observe({ watch: ["state:visit"] }, () => "failed");

export const Publish = observe({ watch: ["var:published"] }, (d) => (d.get("var:published") ? "published" : undefined));
