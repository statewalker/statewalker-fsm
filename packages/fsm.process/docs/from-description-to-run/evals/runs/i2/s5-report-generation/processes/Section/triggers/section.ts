// The Section process's triggers. Draft and Review fire on a stamp the agent returns (the value of
// `fixes` it answered), so a re-visit never fires on the previous round's output. Review counts the
// rounds of fixes: after two, a further fix list ends the loop as `limit`, keeping the notes.
import { observe } from "@statewalker/fsm-process.core/triggers";

const MAX_FIXES = 2;
const ACCEPT = "accept";
const FIX = "fix";
const NONE = "";

export const Draft = observe({ watch: ["var:draftedRound", "var:fixes", "file:/section.md"] }, (d) =>
  d.get("var:draftedRound") === ((d.get("var:fixes") as number | undefined) ?? 0) && d.get("file:/section.md")
    ? "drafted"
    : undefined,
);

export const Review = observe({ watch: ["var:verdict", "var:notes", "var:reviewedRound", "var:fixes"] }, (d) => {
  const n = (d.get("var:fixes") as number | undefined) ?? 0;
  if (d.get("var:reviewedRound") !== n) return undefined;
  const verdict = d.get("var:verdict") as string | undefined;
  const notes = (d.get("var:notes") as string | undefined) ?? NONE;
  if (verdict === ACCEPT) return { event: "accept", assign: { remainingNotes: NONE } };
  if (verdict !== FIX) return undefined;
  if (n < MAX_FIXES) return { event: "fix", facts: { reason: notes }, assign: { fixes: n + 1 } };
  return { event: "limit", assign: { remainingNotes: notes } };
});

export const Publish = observe({ watch: ["var:published"] }, (d) => (d.get("var:published") ? "published" : undefined));
