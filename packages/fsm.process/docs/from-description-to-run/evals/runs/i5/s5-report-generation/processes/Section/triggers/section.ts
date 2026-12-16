// Section's triggers: the writer's and reviewer's round stamps, the bounded fix loop, the publish step.
import { observe } from "@statewalker/fsm-process.core/triggers";

const MAX_FIXES = 2;
const NO_NOTES = "The reviewer asked for fixes without listing them.";

export const Write = observe({ watch: ["var:draftedRound", "var:fixes", "file:/section.md"] }, (d) =>
  Number(d.get("var:draftedRound")) === Number(d.get("var:fixes") ?? 0) + 1 && d.get("file:/section.md")
    ? "drafted"
    : undefined,
);

export const Review = observe(
  { watch: ["var:verdict", "var:notes", "var:reviewedRound", "var:draftedRound", "var:fixes"] },
  (d) => {
    if (Number(d.get("var:reviewedRound")) !== Number(d.get("var:draftedRound"))) return undefined;
    const verdict = String(d.get("var:verdict") ?? "").trim().toLowerCase();
    const notes = String(d.get("var:notes") ?? "").trim();
    if (verdict === "accept") return { event: "accept", assign: { keptNotes: "" } };
    if (verdict !== "fix") return undefined;
    const fixes = Number(d.get("var:fixes") ?? 0);
    if (fixes < MAX_FIXES)
      return { event: "fix", facts: { reason: notes || NO_NOTES }, assign: { fixes: fixes + 1 } };
    return { event: "limit", assign: { keptNotes: notes || NO_NOTES } };
  },
);

export const Publish = observe({ watch: ["state:visit"] }, () => "published");
