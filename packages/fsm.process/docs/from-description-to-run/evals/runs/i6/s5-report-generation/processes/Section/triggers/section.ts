// Section's triggers: the writer's draft for this round, the reviewer's verdict (at most two rounds
// of fixes, then the section is accepted as it is), and the publish step.
import { observe } from "@statewalker/fsm-process.core/triggers";

const MAX_FIXES = 2;
const ACCEPT = "accept";

export const Write = observe({ watch: ["var:draftedRound", "var:fixes", "file:/section.md"] }, (d) => {
  const round = (d.get("var:fixes") as number | undefined) ?? 0;
  return Number(d.get("var:draftedRound")) === round && d.get("file:/section.md") ? "drafted" : undefined;
});

export const Review = observe({ watch: ["var:verdict", "var:notes", "var:reviewedRound", "var:fixes"] }, (d) => {
  const n = (d.get("var:fixes") as number | undefined) ?? 0;
  const verdict = String(d.get("var:verdict") ?? "").trim().toLowerCase();
  if (Number(d.get("var:reviewedRound")) !== n || !verdict) return undefined;
  if (verdict === ACCEPT) return "accept";
  const notes = String(d.get("var:notes") ?? "").trim();
  const reason = notes || "The reviewer listed fixes without naming them.";
  if (n < MAX_FIXES) return { event: "fix", facts: { reason }, assign: { fixes: n + 1 } };
  return "limit";
});

export const Publish = observe({ watch: ["state:visit"] }, () => "published");
