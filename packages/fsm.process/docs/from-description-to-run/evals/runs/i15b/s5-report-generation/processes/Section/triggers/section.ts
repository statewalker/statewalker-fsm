import { observe } from "@statewalker/fsm.process/triggers";

type Sec = { index: number; heading: string; bullets: string[]; question?: string };
const BOUNDS = 3; // the third bounced check fails the section
const FIX_ROUNDS = 2; // "after two rounds of fixes the section is accepted as it is"
const ACCEPT = "accept";
const FIX = "fix";

const lines = (t: string) => t.split("\n").map((l) => l.trim()).filter(Boolean);
const noteLines = (n: unknown) =>
  lines(String(n ?? "")).map((l) => l.replace(/^[-*]\s*/, "")).filter(Boolean);

function draftProblems(text: string, sec: Sec, lastDraft?: string, previous?: string): string[] {
  const problems: string[] = [];
  const first = text.split("\n")[0]?.trim();
  if (first !== `## ${sec.heading}`) problems.push(`the first line must be exactly \`## ${sec.heading}\``);
  if (text.split("\n").slice(1).some((l) => /^#{1,2}\s/.test(l)))
    problems.push("no other `#` or `##` heading may follow the first line (use `###`)");
  if (lastDraft !== undefined && text === lastDraft)
    problems.push("section.md is unchanged: revise it for the reviewer's notes");
  if (previous !== undefined && text.trim() === previous.trim())
    problems.push("section.md is the text the requester asked to change: apply the change request");
  return problems;
}

export const Draft = observe(
  { watch: ["file:/section.md", "var:section", "var:lastDraft", "var:previous", "var:draftBounces", "var:reviewNotes"] },
  (d) => {
    const text = d.get("file:/section.md") as string | undefined;
    if (text === undefined) return undefined;
    const sec = d.get("var:section") as Sec;
    const lastDraft = d.get("var:reviewNotes") !== undefined ? (d.get("var:lastDraft") as string | undefined) : undefined;
    const problems = draftProblems(text, sec, lastDraft, d.get("var:previous") as string | undefined);
    if (!problems.length) return { event: "drafted", assign: { lastDraft: text } };
    const bounces = ((d.get("var:draftBounces") as number | undefined) ?? 0) + 1;
    if (bounces >= BOUNDS) return { event: "failed", assign: { draftBounces: bounces } };
    return { event: "redraft", facts: { reason: `Check: ${problems.join("; ")}` }, assign: { draftBounces: bounces } };
  },
);

export const Review = observe(
  { watch: ["var:verdict", "var:notes", "var:fixes", "var:reviewBounces"] },
  (d) => {
    const raw = d.get("var:verdict");
    if (raw === undefined) return undefined;
    const verdict = String(raw).replace(/["'\s]/g, "").toLowerCase();
    const notes = noteLines(d.get("var:notes"));
    if (verdict === ACCEPT) return { event: "accepted", assign: { remainingNotes: [] } };
    if (verdict === FIX && notes.length) {
      const fixes = (d.get("var:fixes") as number | undefined) ?? 0;
      if (fixes >= FIX_ROUNDS) return { event: "accepted", assign: { remainingNotes: notes } };
      return {
        event: "fix",
        facts: { reason: notes.map((n) => `- ${n}`).join("\n") },
        assign: { fixes: fixes + 1, reviewNotes: notes },
      };
    }
    const bounces = ((d.get("var:reviewBounces") as number | undefined) ?? 0) + 1;
    if (bounces >= BOUNDS) return { event: "failed", assign: { reviewBounces: bounces } };
    return {
      event: "recheck",
      facts: { reason: "Check: verdict must be `accept` or `fix`, and `fix` needs notes, one per line" },
      assign: { reviewBounces: bounces },
    };
  },
);

export const Publish = observe({ watch: ["var:published"] }, (d) =>
  d.get("var:published") ? "published" : undefined,
);
