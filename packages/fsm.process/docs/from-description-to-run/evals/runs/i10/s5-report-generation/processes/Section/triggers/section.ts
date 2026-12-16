// Section's triggers: the writer's draft, the reviewer's verdict (fix at most twice, then accept as is
// with the notes kept), and the hand-over to the report.
import { observe } from "@statewalker/fsm.process/triggers";

const FIX_ROUNDS = 2;
const NONE = "";

export const Draft = observe({ watch: ["file:/section.md"] }, (d) => {
  const text = d.get("file:/section.md") as string | undefined;
  if (text === undefined) return undefined;
  return text.trim() ? "drafted" : "failed";
});

export const Review = observe({ watch: ["var:verdict", "file:/review.md", "state:visit"] }, (d) => {
  const raw = d.get("var:verdict");
  const notes = String(d.get("file:/review.md") ?? "").trim();
  if (raw === undefined) return undefined;
  const verdict = String(raw).toLowerCase().replace(/[^a-z]/g, "");
  const visit = (d.get("state:visit") as number | undefined) ?? 1;
  if (verdict === "accept") return { event: "accept", assign: { remainingNotes: NONE } };
  if (verdict === "fix" && notes && visit > FIX_ROUNDS) return { event: "limit", assign: { remainingNotes: notes } };
  if (verdict === "fix" && notes) return { event: "fix", facts: { reason: notes } };
  return "failed";
});

export const Publish = observe({ watch: ["state:visit"] }, () => "published");
