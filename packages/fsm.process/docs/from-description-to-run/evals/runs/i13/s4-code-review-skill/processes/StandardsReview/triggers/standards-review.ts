// StandardsReview's triggers: the report's form (smells are judgement calls), its publication, the failure leaf.
import { observe } from "@statewalker/fsm.process/triggers";

const SMELLS = ["Mysterious Name", "Duplicated Code", "Feature Envy", "Data Clumps", "Primitive Obsession", "Repeated Switches",
  "Shotgun Surgery", "Divergent Change", "Speculative Generality", "Message Chains", "Middle Man", "Refused Bequest"];
const problems = (text: string): string[] => {
  const lines = text.split("\n").map((l) => l.trim()).filter((l) => l.startsWith("- "));
  if (!lines.length) return /No findings\./i.test(text) ? [] : ["The report has no `- ` finding lines and does not say `No findings.`"];
  const out: string[] = [];
  for (const l of lines) {
    const m = /^- (hard|judgement):/i.exec(l);
    if (!m) out.push(`not \`- hard:\` or \`- judgement:\`: ${l}`);
    else if (m[1].toLowerCase() === "hard" && SMELLS.some((s) => new RegExp(`possible ${s}`, "i").test(l)))
      out.push(`a baseline smell is always a judgement call, never hard: ${l}`);
  }
  return out;
};

// Done when every finding is tagged hard or judgement and no hard finding is a baseline smell.
export const ReviewStandards = observe({ watch: ["file:/standards.md", "var:worst", "state:visit"] }, (d) => {
  const text = String(d.get("file:/standards.md") ?? "");
  if (!text.trim() || d.get("var:worst") === undefined) return "failed";
  const bad = problems(text);
  if (!bad.length) return "written";
  if (((d.get("state:visit") as number) ?? 1) >= 3) return { event: "checkFailed", assign: { lastProblems: bad } };
  return { event: "misfiled", facts: { reason: `Check: ${bad.join("; ")}` } };
});

export const PublishStandards = observe({ watch: ["var:published"] }, (d) => (d.get("var:published") ? "published" : undefined));

export const StandardsFailed = observe({ watch: ["state:visit"] }, () => "failed");
