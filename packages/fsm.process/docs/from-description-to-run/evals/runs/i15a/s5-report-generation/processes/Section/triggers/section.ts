// Section's triggers: the writer's draft check, the reviewer's verdict with the two-rounds bound,
// publishing to the shared data.
import { observe } from "@statewalker/fsm.process/triggers";

const HEADING = /^#{1,2}\s/m;
const flat = (s: unknown) => String(s ?? "").replace(/[#*_`>\-\s]+/g, " ").trim();
const notesText = (n: unknown) =>
  (Array.isArray(n) ? n.map(String).join("\n") : String(n ?? "")).trim();

export const Draft = observe(
  { watch: ["file:/section.md", "var:lastDraft", "var:fixRequested", "var:bounces"] },
  (d) => {
    const text = d.get("file:/section.md") as string | undefined;
    const problems: string[] = [];
    if (!text || !text.trim()) problems.push("section.md is blank");
    else if (HEADING.test(text)) problems.push("section.md has a heading of level one or two");
    else if (d.get("var:fixRequested") && flat(text) === flat(d.get("var:lastDraft")))
      problems.push("section.md is unchanged after the reviewer's fix request");
    const bounces = (d.get("var:bounces") as number | undefined) ?? 0;
    if (problems.length && bounces >= 2) return { event: "checkFailed", assign: { bounces: bounces + 1 } };
    if (problems.length)
      return { event: "recheck", facts: { reason: `Check: ${problems.join("; ")}.` }, assign: { bounces: bounces + 1 } };
    return {
      event: "drafted",
      assign: { lastDraft: text, fixRequested: false, verdict: undefined, notes: undefined },
    };
  },
);

export const Review = observe(
  { watch: ["var:verdict", "var:notes", "var:fixes", "var:bounces"] },
  (d) => {
    const raw = d.get("var:verdict");
    if (raw === undefined) return undefined;
    const verdict = String(raw).replace(/["'\s]/g, "").toLowerCase();
    const notes = notesText(d.get("var:notes"));
    const fixes = (d.get("var:fixes") as number | undefined) ?? 0;
    const bounces = (d.get("var:bounces") as number | undefined) ?? 0;
    let problem = "";
    if (verdict === "accept") return { event: "accepted", assign: { finalNotes: "" } };
    if (verdict === "fix" && notes && fixes < 2)
      return { event: "fix", facts: { reason: `Reviewer: ${notes}` }, assign: { fixes: fixes + 1, fixRequested: true } };
    if (verdict === "fix" && notes) return { event: "accepted", assign: { finalNotes: notes } };
    if (verdict === "fix") problem = "a fix verdict needs notes saying what to fix";
    else problem = `verdict must be "accept" or "fix", not "${verdict}"`;
    if (bounces >= 2) return { event: "checkFailed", assign: { bounces: bounces + 1 } };
    return { event: "recheck", facts: { reason: `Check: ${problem}.` }, assign: { bounces: bounces + 1 } };
  },
);

export const Publish = observe({ watch: ["var:published"] }, (d) => (d.get("var:published") ? "published" : undefined));

export const Broken = observe({ watch: ["state:visit"] }, () => "failed");
