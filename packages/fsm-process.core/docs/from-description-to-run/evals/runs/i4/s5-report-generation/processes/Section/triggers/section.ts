// The Section process's triggers: the writer's and the reviewer's results for this round, the
// bounded fix loop (at most two rounds of fixes), and the publish to the shared data.
import { observe } from "@statewalker/fsm-process.core/triggers";

const MAX_FIXES = 2;
const ACCEPT = "accept";

export const Draft = observe({ watch: ["var:draftedRound", "var:fixes", "file:/section.md"] }, (d) => {
  const round = (d.get("var:fixes") as number | undefined) ?? 0;
  return d.get("var:draftedRound") === round && d.get("file:/section.md") ? "drafted" : undefined;
});

export const Check = observe(
  { watch: ["var:verdict", "var:checkedRound", "var:fixes", "file:/review.md"] },
  (d) => {
    const fixes = (d.get("var:fixes") as number | undefined) ?? 0;
    const review = d.get("file:/review.md") as string | undefined;
    if (d.get("var:checkedRound") !== fixes || !review) return undefined;
    if (d.get("var:verdict") === ACCEPT) return { event: "accepted", assign: { keepNotes: false } };
    if (fixes >= MAX_FIXES) return { event: "limit", assign: { keepNotes: true } };
    return { event: "fix", facts: { reason: review.trim() }, assign: { fixes: fixes + 1 } };
  },
);

export const Publish = observe({ watch: ["var:published"] }, (d) => (d.get("var:published") ? "published" : undefined));
