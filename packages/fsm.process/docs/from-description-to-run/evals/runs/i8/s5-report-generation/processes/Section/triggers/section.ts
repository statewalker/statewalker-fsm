// The Section process's triggers: the writer's draft must start with its heading; the reviewer's verdict
// is accept, or fix with notes; after two rounds of fixes a third "fix" accepts the section with its notes.
import { observe } from "@statewalker/fsm.process/triggers";

export const Write = observe({ watch: ["file:/section.md", "var:heading", "var:writeTries"] }, (d) => {
  const t = d.get("file:/section.md") as string | undefined;
  const heading = String(d.get("var:heading") ?? "").trim();
  const tries = (d.get("var:writeTries") as number | undefined) ?? 0;
  const first = (t ?? "").split("\n").find((l) => l.trim())?.trim();
  if (first === `## ${heading}`) return { event: "drafted", assign: { writeTries: 0 } };
  if (tries + 1 >= 3) return "failed";
  return {
    event: "malformed",
    facts: { reason: `section.md must start with the line "## ${heading}"; its first line was "${first ?? ""}".` },
    assign: { writeTries: tries + 1 },
  };
});

export const Review = observe(
  { watch: ["var:verdict", "var:notes", "var:fixRound", "var:reviewTries"] },
  (d) => {
    const verdict = String(d.get("var:verdict") ?? "").trim();
    const raw = d.get("var:notes");
    const notes = (Array.isArray(raw) ? raw.join("\n") : String(raw ?? "")).trim();
    const round = (d.get("var:fixRound") as number | undefined) ?? 0;
    const tries = (d.get("var:reviewTries") as number | undefined) ?? 0;
    if (verdict === "accept") return { event: "accept", assign: { remainingNotes: "", reviewTries: 0 } };
    if (verdict === "fix" && notes) {
      if (round >= 2) return { event: "acceptWithNotes", assign: { remainingNotes: notes, reviewTries: 0 } };
      return { event: "fix", facts: { reason: notes }, assign: { fixRound: round + 1, reviewTries: 0 } };
    }
    if (tries + 1 >= 3) return "failed";
    return {
      event: "unclear",
      facts: { reason: `The verdict was "${verdict}"${verdict === "fix" ? " with no notes" : ""}: give accept, or fix with notes.` },
      assign: { reviewTries: tries + 1 },
    };
  },
);

export const Publish = observe({ watch: ["var:published"] }, (d) => (d.get("var:published") ? "published" : undefined));
