// Section's triggers: a draft check, a bounded agent review, failure leaves; the result goes to the shared data.
import { observe } from "@statewalker/fsm.process/triggers";

const plain = (s: unknown) => String(s ?? "").replace(/\s+/g, " ").trim();
const VERDICTS = ["accept", "fix"];

// The draft sits under a ## heading in report.md: no # or ## heading of its own; after a fix or a requested change it must differ.
// Check failures and invalid verdicts share `bounces`: `checkFailed` on the third.
export const Draft = observe({ watch: ["file:/draft.md", "var:lastDraft", "var:previous", "var:bounces"] }, (d) => {
  const text = String(d.get("file:/draft.md") ?? "");
  const last = d.get("var:lastDraft") as string | undefined;
  const before = last ?? String(d.get("var:previous") ?? "");
  const problems: string[] = [];
  if (!text.trim()) problems.push("draft.md is empty");
  if (/^#{1,2}\s/m.test(text)) problems.push("draft.md has a # or ## heading");
  if (before.trim() && plain(before) === plain(text)) problems.push("draft.md is unchanged: apply the fixes or the requested changes");
  // New work for the reviewer clears its verdict, so a silent reviewer fails instead of repeating the last one.
  if (!problems.length) return { event: "drafted", assign: { lastDraft: text, verdict: undefined, notes: undefined } };
  const bounces = Number(d.get("var:bounces") ?? 0) + 1;
  const reason = `Check: ${problems.join("; ")}.`;
  return bounces >= 3 ? { event: "checkFailed", facts: { reason } } : { event: "revise", facts: { reason }, assign: { bounces } };
});

// Two rounds of fixes, then accepted as it is with the remaining notes kept. Only real fix requests count in `fixes`.
export const Review = observe({ watch: ["var:verdict", "var:notes", "var:fixes", "var:bounces"] }, (d) => {
  const verdict = String(d.get("var:verdict") ?? "").replace(/["'\s]/g, "").toLowerCase();
  const notes = String(d.get("var:notes") ?? "").trim();
  const fixes = Number(d.get("var:fixes") ?? 0);
  if (verdict === "accept") return { event: "accepted", assign: { keptNotes: notes } }; // minor remarks on an accept are remaining notes too
  if (verdict === "fix" && notes) {
    if (fixes >= 2) return { event: "accepted", assign: { keptNotes: notes } };
    return { event: "fix", facts: { reason: `Reviewer: ${plain(notes)}` }, assign: { fixes: fixes + 1 } };
  }
  const bounces = Number(d.get("var:bounces") ?? 0) + 1;
  const reason = VERDICTS.includes(verdict)
    ? "Check: a fix verdict needs notes saying what to fix."
    : `Check: verdict must be accept or fix, not "${verdict}".`;
  return bounces >= 3 ? { event: "checkFailed", facts: { reason } } : { event: "invalid", facts: { reason }, assign: { bounces } };
});

export const GaveUp = observe({ watch: ["state:visit"] }, () => "failed");
export const TimedOut = observe({ watch: ["state:visit"] }, () => "failed");
export const Publish = observe({ watch: ["var:published"] }, (d) => (d.get("var:published") ? "published" : undefined));
