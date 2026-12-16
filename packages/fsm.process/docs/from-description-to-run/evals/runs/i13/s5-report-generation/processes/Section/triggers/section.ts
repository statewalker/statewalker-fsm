// Section's triggers. Draft checks that a fix round changed the file (an unchanged revision goes
// back, counted in the two fix rounds); Review maps the verdict: fix below two rounds, accepted at
// the bound with the notes kept; a verdict that is neither goes back to the reviewer, counted too.
import { observe } from "@statewalker/fsm.process/triggers";

const MAX_FIX_ROUNDS = 2;
const norm = (s: unknown) => String(s ?? "").replace(/\s+/g, " ").trim();
const notesText = (v: unknown) => (Array.isArray(v) ? v.map(String).join("\n") : String(v ?? "")).trim();

export const Draft = observe(
  { watch: ["file:/section.md", "state:visit", "var:lastDraft", "var:fixRounds", "var:notes"] },
  (d) => {
    const text = d.get("file:/section.md") as string | undefined;
    if (text === undefined) return undefined;
    const rounds = (d.get("var:fixRounds") as number | undefined) ?? 0;
    const visit = d.get("state:visit") as number;
    const last = d.get("var:lastDraft") as string | undefined;
    const unchanged = !norm(text) || (visit > 1 && last !== undefined && norm(text) === norm(last));
    if (unchanged && rounds < MAX_FIX_ROUNDS)
      return {
        event: "unchanged",
        facts: {
          reason: `Check: section.md is unchanged (or empty); revise it per the reviewer's notes:\n${notesText(d.get("var:notes"))}`,
        },
        assign: { fixRounds: rounds + 1 },
      };
    return { event: "drafted", assign: { lastDraft: text } };
  },
);

export const Review = observe({ watch: ["var:verdict", "var:notes", "var:fixRounds"] }, (d) => {
  const raw = d.get("var:verdict");
  if (raw === undefined) return undefined;
  const verdict = String(raw).replace(/["'`.\s]/g, "").toLowerCase();
  const notes = notesText(d.get("var:notes"));
  const rounds = (d.get("var:fixRounds") as number | undefined) ?? 0;
  if (verdict === "accept") return { event: "accepted", assign: { keptNotes: "" } };
  if (verdict === "fix" && notes) {
    return rounds < MAX_FIX_ROUNDS
      ? { event: "fix", facts: { reason: `Review: ${notes}` }, assign: { fixRounds: rounds + 1 } }
      : { event: "accepted", assign: { keptNotes: notes } };
  }
  return rounds < MAX_FIX_ROUNDS
    ? {
        event: "unclear",
        facts: { reason: "Check: the verdict must be exactly accept or fix, and fix must list at least one note." },
        assign: { fixRounds: rounds + 1 },
      }
    : { event: "accepted", assign: { keptNotes: notes || `The reviewer's last verdict was "${String(raw)}".` } };
});

export const TimedOut = observe({ watch: ["state:visit"] }, () => "failed");

export const Publish = observe({ watch: ["var:published"] }, (d) => (d.get("var:published") ? "published" : undefined));
