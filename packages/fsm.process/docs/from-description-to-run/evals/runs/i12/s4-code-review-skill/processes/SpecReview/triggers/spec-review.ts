// SpecReview's triggers: the report's form is checked (the three headings, every finding quoting
// a line of the spec, findings counting the bullets); three attempts, then GiveUp fails the child.
import { observe } from "@statewalker/fsm.process/triggers";

const HEADINGS = ["### Missing or partial", "### Not asked for", "### Looks wrong"];
const flat = (s: string) => s.toLowerCase().replace(/[`*_>#]/g, "").replace(/^\s*-\s+/gm, "").replace(/\s+/g, " ").trim();
const sections = (text: string) => {
  const out: Record<string, string[]> = {};
  let current = "";
  for (const line of text.split("\n")) {
    if (/^#{1,6}\s/.test(line)) { current = line.trim(); out[current] = out[current] ?? []; continue; }
    if (/^\s*[-*]\s+/.test(line) && current) out[current].push(line.trim().replace(/^[-*]\s+/, ""));
  }
  return out;
};
const problemsOf = (text: string, spec: string, findings: unknown) => {
  const s = sections(text);
  const problems: string[] = [];
  for (const h of HEADINGS) if (!s[h]) problems.push(`report.md has no "${h}" heading`);
  const bullets = HEADINGS.flatMap((h) => s[h] ?? []);
  for (const b of bullets) {
    const quote = /spec:\s*"([^"]+)"\s*$/.exec(b)?.[1];
    if (!quote) problems.push(`the finding "${b.slice(0, 60)}" does not end with spec: "<quoted line>"`);
    else if (!flat(spec).includes(flat(quote).replace(/[.]$/, ""))) problems.push(`the quote "${quote.slice(0, 60)}" is not a line of the spec`);
  }
  if (Number(findings) !== bullets.length) problems.push(`findings is ${findings} but report.md has ${bullets.length} findings`);
  return problems;
};

export const Review = observe(
  { watch: ["file:/report.md", "var:findings", "var:worst", "var:spec", "state:visit"] },
  (d) => {
    const text = d.get("file:/report.md") as string | undefined;
    if (text === undefined || d.get("var:findings") === undefined) return undefined;
    const problems = problemsOf(text, String(d.get("var:spec") ?? ""), d.get("var:findings"));
    if (!problems.length) return "reviewed";
    const reason = problems.join("; ");
    if (Number(d.get("state:visit")) >= 3) return { event: "checkFailed", assign: { reportProblem: reason } };
    return { event: "revise", facts: { reason } };
  },
);

export const Publish = observe({ watch: ["var:published"] }, (d) => (d.get("var:published") ? "published" : undefined));

export const GiveUp = observe({ watch: ["state:visit"] }, () => "failed");
