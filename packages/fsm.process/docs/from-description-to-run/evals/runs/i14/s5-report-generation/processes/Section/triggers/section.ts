// Section's triggers: the writer's draft (changed after a fix request), the reviewer's verdict
// (two rounds of fixes at most, then accepted as it is), publishing, and the abort leaf.
import { observe } from "@statewalker/fsm.process/triggers";

const norm = (s: string) => s.replace(/[#*_`>\-]/g, "").replace(/\s+/g, " ").trim();

export const Draft = observe({ watch: ["file:/section.md", "var:seen", "var:bounces"] }, (d) => {
  const text = d.get("file:/section.md") as string | undefined;
  if (!text?.trim()) return undefined;
  const seen = d.get("var:seen") as string | undefined;
  if (seen !== undefined && norm(seen) === norm(text)) {
    const bounces = ((d.get("var:bounces") as number | undefined) ?? 0) + 1;
    if (bounces >= 3) return { event: "checkFailed", assign: { bounces } };
    return { event: "unchanged", facts: { reason: "Check: section.md is unchanged since the reviewer asked for fixes; apply the reviewer's notes." }, assign: { bounces } };
  }
  return { event: "drafted", assign: { verdict: undefined, notes: undefined } };
});

export const Review = observe({ watch: ["var:verdict", "var:notes", "var:fixes", "var:bounces", "file:/section.md"] }, (d) => {
  const raw = d.get("var:verdict");
  if (raw === undefined) return undefined;
  const verdict = String(raw).replace(/["'\s.]/g, "").toLowerCase();
  const notesRaw = d.get("var:notes");
  const notes = (Array.isArray(notesRaw) ? notesRaw.join("\n") : String(notesRaw ?? "")).trim();
  const fixes = (d.get("var:fixes") as number | undefined) ?? 0;
  if (verdict === "accept") return { event: "accepted", assign: { keptNotes: "", fixes } };
  if (verdict === "fix" && notes) {
    if (fixes >= 2) return { event: "accepted", assign: { keptNotes: notes, fixes } };
    return { event: "fix", facts: { reason: notes }, assign: { fixes: fixes + 1, seen: d.get("file:/section.md") as string } };
  }
  const bounces = ((d.get("var:bounces") as number | undefined) ?? 0) + 1;
  if (bounces >= 3) return { event: "checkFailed", assign: { bounces } };
  return { event: "invalid", facts: { reason: "Check: return the variable verdict as exactly accept or fix, and with fix the variable notes listing what to fix." }, assign: { bounces } };
});

export const Publish = observe({ watch: ["var:published"] }, (d) => (d.get("var:published") ? "published" : undefined));

export const Abort = observe({ watch: ["state:visit"] }, () => "failed");
