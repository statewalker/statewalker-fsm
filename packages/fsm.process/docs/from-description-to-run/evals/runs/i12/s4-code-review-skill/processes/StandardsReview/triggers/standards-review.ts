// StandardsReview's triggers: the report's form is checked (every hard violation cites a
// standards document of the list, every judgement call is labelled "possible", findings counts
// the bullets); three attempts, then GiveUp fails the child.
import { observe } from "@statewalker/fsm.process/triggers";

const HARD = "### Hard violations";
const JUDGEMENT = "### Judgement calls";
const sections = (text: string) => {
  const out: Record<string, string[]> = {};
  let current = "";
  for (const line of text.split("\n")) {
    if (/^#{1,6}\s/.test(line)) { current = line.trim(); out[current] = out[current] ?? []; continue; }
    if (/^\s*[-*]\s+/.test(line) && current) out[current].push(line.trim().replace(/^[-*]\s+/, ""));
  }
  return out;
};
const problemsOf = (text: string, sources: string[], findings: unknown) => {
  const s = sections(text);
  const problems: string[] = [];
  if (!s[HARD]) problems.push(`report.md has no "${HARD}" heading`);
  if (!s[JUDGEMENT]) problems.push(`report.md has no "${JUDGEMENT}" heading`);
  for (const b of s[HARD] ?? []) {
    const cited = /\(standard:\s*`?([^\s`—–)]+)`?/.exec(b)?.[1]?.replace(/^\.\//, "");
    if (!cited || !sources.includes(cited))
      problems.push(`the hard violation "${b.slice(0, 60)}" cites no standards document of the list (${sources.join(", ")}); a baseline smell is a judgement call`);
  }
  for (const b of s[JUDGEMENT] ?? []) if (!/^possible\s/i.test(b)) problems.push(`the judgement call "${b.slice(0, 60)}" does not start with "possible"`);
  const count = (s[HARD] ?? []).length + (s[JUDGEMENT] ?? []).length;
  if (Number(findings) !== count) problems.push(`findings is ${findings} but report.md has ${count} findings`);
  return problems;
};

export const Review = observe(
  { watch: ["file:/report.md", "var:findings", "var:worst", "var:standardsSources", "state:visit"] },
  (d) => {
    const text = d.get("file:/report.md") as string | undefined;
    if (text === undefined || d.get("var:findings") === undefined) return undefined;
    const sources = ((d.get("var:standardsSources") as string[] | undefined) ?? []).map((p) => p.replace(/^\.\//, ""));
    const problems = problemsOf(text, sources, d.get("var:findings"));
    if (!problems.length) return "reviewed";
    const reason = problems.join("; ");
    if (Number(d.get("state:visit")) >= 3) return { event: "checkFailed", assign: { reportProblem: reason } };
    return { event: "revise", facts: { reason } };
  },
);

export const Publish = observe({ watch: ["var:published"] }, (d) => (d.get("var:published") ? "published" : undefined));

export const GiveUp = observe({ watch: ["state:visit"] }, () => "failed");
