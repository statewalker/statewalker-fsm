// Section's triggers: the writer's format check, the reviewer's verdict with its two fix rounds, the child's failure.
import { observe } from "@statewalker/fsm.process/triggers";

// The writer's section: present, no headings (it goes under the outline's heading), changed after a fix request.
export const Draft = observe({ watch: ["file:/section.md", "var:lastDraft", "var:fixPending", "var:draftTries"] }, (d) => {
  const text = String(d.get("file:/section.md") ?? "");
  const problems: string[] = [];
  if (!text.trim()) problems.push("section.md is empty");
  else if (/^\s*#/m.test(text)) problems.push("section.md has a heading line: write the text only");
  if (d.get("var:fixPending") && text === d.get("var:lastDraft")) problems.push("section.md is unchanged since the reviewer asked for fixes");
  if (!problems.length)
    // new work for the reviewer: clear its outputs, so a silent reviewer fails rather than repeats
    return { event: "drafted", assign: { lastDraft: text, fixPending: false, draftTries: 0, verdict: undefined, notes: undefined } };
  const tries = Number(d.get("var:draftTries") ?? 0) + 1;
  const reason = `Check: ${problems.join("; ")}.`;
  return tries >= 3 ? { event: "checkFailed", facts: { reason } } : { event: "redraft", facts: { reason }, assign: { draftTries: tries } };
});

// accept, or fix with notes; after two rounds of fixes a fix verdict accepts the section as it is, keeping the notes.
export const Review = observe({ watch: ["var:verdict", "var:notes", "var:fixes", "var:bounces"] }, (d) => {
  const verdict = String(d.get("var:verdict") ?? "").replace(/["'\s]/g, "").toLowerCase();
  const notes = String(d.get("var:notes") ?? "").trim();
  const fixes = Number(d.get("var:fixes") ?? 0);
  if (verdict === "accept") return { event: "accepted", assign: { remainingNotes: "" } };
  if (verdict === "fix" && notes) {
    if (fixes < 2) return { event: "fix", facts: { reason: notes }, assign: { fixes: fixes + 1, fixPending: true } };
    return { event: "acceptedAsIs", assign: { remainingNotes: notes } };
  }
  const bounces = Number(d.get("var:bounces") ?? 0) + 1;
  const reason = verdict === "fix"
    ? "Check: a fix verdict needs notes listing what to fix."
    : `Check: verdict must be accept or fix, not "${verdict}".`;
  return bounces >= 3 ? { event: "checkFailed", facts: { reason } } : { event: "invalid", facts: { reason }, assign: { bounces } };
});

export const Failed = observe({ watch: ["state:visit"] }, () => "failed");
export const Publish = observe({ watch: ["var:published"] }, (d) => (d.get("var:published") ? "published" : undefined));
