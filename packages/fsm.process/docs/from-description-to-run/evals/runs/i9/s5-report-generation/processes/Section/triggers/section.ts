import { observe } from "@statewalker/fsm.process/triggers";

const TRIES = 3; // a failed check sends the work back twice, then fails
const FIX_ROUNDS = 2; // the source: after two rounds of fixes, accepted as it is

// The draft must sit under the outline's heading, so the assembly keeps the outline's order.
export const Draft = observe({ watch: ["file:/section.md", "var:heading", "var:draftTries"] }, (d) => {
  const text = String(d.get("file:/section.md") ?? "");
  const heading = String(d.get("var:heading") ?? "").trim();
  const first = text.split("\n").find((l) => l.trim()) ?? "";
  if (first.trim() === `## ${heading}` && text.split("\n").filter((l) => l.trim()).length > 1)
    return { event: "drafted", assign: { draftTries: 0 } };
  const tries = ((d.get("var:draftTries") as number | undefined) ?? 0) + 1;
  if (tries >= TRIES) return { event: "failed", assign: { draftTries: tries } };
  return {
    event: "bad",
    facts: { reason: `section.md must start with the line "## ${heading}" followed by the section's text; its first line is "${first.trim()}".` },
    assign: { draftTries: tries },
  };
});

// The reviewer's verdict: accept, or fix with notes; past two fix rounds a fix is accepted as it is.
export const Review = observe(
  { watch: ["var:verdict", "var:notes", "var:fixRound", "var:reviewTries"] },
  (d) => {
    const raw = d.get("var:verdict");
    if (raw === undefined) return undefined;
    const verdict = String(raw).replace(/["'\s.]/g, "").toLowerCase();
    const notes = String(d.get("var:notes") ?? "").trim();
    const round = (d.get("var:fixRound") as number | undefined) ?? 0;
    if (verdict === "accept") return { event: "accepted", assign: { remainingNotes: "", reviewTries: 0 } };
    if (verdict === "fix" && notes && round < FIX_ROUNDS)
      return {
        event: "fix",
        facts: { reason: `The reviewer asked for fixes (round ${round + 1} of ${FIX_ROUNDS}): ${notes.replace(/\n+/g, " / ")}` },
        assign: { fixRound: round + 1, reviewTries: 0, draftTries: 0 },
      };
    if (verdict === "fix" && notes) return { event: "limit", assign: { remainingNotes: notes, reviewTries: 0 } };
    const tries = ((d.get("var:reviewTries") as number | undefined) ?? 0) + 1;
    if (tries >= TRIES) return { event: "failed", assign: { reviewTries: tries } };
    return {
      event: "bad",
      facts: { reason: `The review is unusable: verdict was "${String(raw)}"${verdict === "fix" ? " with no notes" : ""}; it must be accept, or fix with notes.` },
      assign: { reviewTries: tries },
    };
  },
);

export const Publish = observe({ watch: ["var:published"] }, (d) => (d.get("var:published") ? "published" : undefined));
