// Section triggers. Review verdicts carry the revision they judge, so a verdict left from an
// earlier review never fires on a later visit.
import { observe } from "@statewalker/fsm-process.core/triggers";

export const DraftSection = observe({ watch: ["var:revisions", "file:/section.md"] }, (d) =>
  d.get("var:revisions") === 0 && d.get("file:/section.md") ? "drafted" : undefined,
);

export const ReviewSection = observe(
  { watch: ["var:verdict", "var:reviewedRevision", "var:revisions", "file:/notes.md"] },
  (d) => {
    if (!d.get("file:/notes.md")) return undefined;
    if (d.get("var:reviewedRevision") !== d.get("var:revisions")) return undefined;
    const v = d.get("var:verdict");
    if (v === "accept") return "accepted";
    if (v === "fix") return "needsFixes";
    return undefined;
  },
);

export const CountRounds = observe({ watch: ["state:visit"] }, (d) => {
  const visit = (d.get("state:visit") as number | undefined) ?? 1;
  return visit <= 2
    ? { event: "revise", assign: { fixRound: visit } }
    : { event: "roundsExhausted", assign: { fixRound: visit } };
});

export const ReviseSection = observe({ watch: ["var:revisions", "var:reviewedRevision", "file:/section.md"] }, (d) => {
  const rev = d.get("var:revisions") as number | undefined;
  const reviewed = d.get("var:reviewedRevision") as number | undefined;
  return typeof rev === "number" && typeof reviewed === "number" && rev > reviewed && d.get("file:/section.md")
    ? "revised"
    : undefined;
});

export const KeepSection = observe({ watch: ["var:keptPath"] }, (d) => (d.get("var:keptPath") ? "kept" : undefined));
