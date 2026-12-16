// The Section process's triggers. Draft and Review match a stamp the agent returns to the round
// (rounds of fixes asked so far); Review allows two rounds of fixes, then accepts the section as
// it is and keeps the reviewer's notes.
import { observe } from "@statewalker/fsm-process.core/triggers";

const MAX_FIX_ROUNDS = 2;
const VERDICT_ACCEPT = "accept";
const VERDICT_FIX = "fix";

export const Draft = observe({ watch: ["var:draftedRound", "var:round", "file:/draft.md"] }, (d) => {
  const round = (d.get("var:round") as number | undefined) ?? 0;
  return d.get("file:/draft.md") && d.get("var:draftedRound") === round ? "drafted" : undefined;
});

export const Review = observe(
  { watch: ["var:reviewedRound", "var:round", "var:verdict", "var:notes"] },
  (d) => {
    const round = (d.get("var:round") as number | undefined) ?? 0;
    if (d.get("var:reviewedRound") !== round) return undefined;
    const verdict = d.get("var:verdict") as string | undefined;
    const notes = String(d.get("var:notes") ?? "").trim();
    if (verdict === VERDICT_ACCEPT) return { event: "accept", assign: { remainingNotes: "" } };
    if (verdict !== VERDICT_FIX) return undefined;
    if (round < MAX_FIX_ROUNDS) {
      return { event: "fix", facts: { reason: notes || "The reviewer asked for fixes." }, assign: { round: round + 1 } };
    }
    return { event: "limit", assign: { remainingNotes: notes } };
  },
);

export const Publish = observe({ watch: ["var:published"] }, (d) => (d.get("var:published") ? "published" : undefined));
