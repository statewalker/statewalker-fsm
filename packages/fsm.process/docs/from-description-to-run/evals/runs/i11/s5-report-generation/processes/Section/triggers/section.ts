// Section's triggers: the draft exists; the review accepts, asks for fixes (two rounds at most:
// at the third review the section is accepted as it is, the notes kept), or is unusable (failed).
import { observe } from "@statewalker/fsm.process/triggers";

export const Draft = observe({ watch: ["file:/section.md"] }, (d) =>
  String(d.get("file:/section.md") ?? "").trim() ? "drafted" : undefined,
);

export const Review = observe({ watch: ["var:verdict", "var:notes", "state:visit"] }, (d) => {
  const raw = d.get("var:verdict");
  if (raw === undefined) return undefined;
  const verdict = String(raw).replace(/["'`*\s.]/g, "").toLowerCase();
  const notes = String(d.get("var:notes") ?? "").trim();
  const visit = (d.get("state:visit") as number | undefined) ?? 1;
  if (verdict === "accept") return { event: "accept", assign: { remainingNotes: "" } };
  if (verdict !== "fix" || !notes)
    return { event: "failed", facts: { reason: `The review's verdict "${String(raw)}" is neither accept nor fix with notes.` } };
  if (visit >= 3) return { event: "accept", assign: { remainingNotes: notes } };
  return { event: "fix", facts: { reason: notes } };
});

export const TimedOut = observe({ watch: ["state:visit"] }, () => "failed");

export const Publish = observe({ watch: ["var:published"] }, (d) =>
  d.get("var:published") ? "published" : undefined,
);
