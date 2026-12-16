// StandardsReview's triggers. The check: every finding is tagged [hard] or [judgement], and no
// baseline smell is tagged [hard] (the source: "Always a judgement call"). Bounded: three tries.
import { observe } from "@statewalker/fsm.process/triggers";

const SMELLS = [
  "Mysterious Name", "Duplicated Code", "Feature Envy", "Data Clumps", "Primitive Obsession", "Repeated Switches",
  "Shotgun Surgery", "Divergent Change", "Speculative Generality", "Message Chains", "Middle Man", "Refused Bequest",
];

export const StandardsCheck = observe({ watch: ["file:/standards.md", "var:worstFinding", "var:checkTries"] }, (d) => {
  const tries = (d.get("var:checkTries") as number | undefined) ?? 0;
  const text = String(d.get("file:/standards.md") ?? "");
  const findings = text.split("\n").map((l) => l.trim()).filter((l) => /^[-*] /.test(l));
  const problems: string[] = [];
  if (!text.trim()) problems.push("standards.md is empty");
  const untagged = findings.filter((l) => !/^[-*] \[(hard|judgement)\]/i.test(l));
  if (untagged.length) problems.push(`${untagged.length} finding lines are not tagged [hard] or [judgement]`);
  const hardSmells = findings.filter(
    (l) => /^[-*] \[hard\]/i.test(l) && SMELLS.some((s) => l.toLowerCase().includes(s.toLowerCase())),
  );
  if (hardSmells.length)
    problems.push(`a baseline smell is always a judgement call, never [hard]: ${hardSmells[0].slice(0, 120)}`);
  if (d.get("var:worstFinding") === undefined) problems.push("worstFinding is missing");
  if (problems.length) {
    if (tries >= 2) return { event: "checkFailed", assign: { checkProblem: problems.join("; ") } };
    return { event: "retry", assign: { checkTries: tries + 1 }, facts: { reason: problems.join("; ") } };
  }
  return "checked";
});

export const PublishStandards = observe({ watch: ["var:published"] }, (d) => (d.get("var:published") ? "published" : undefined));

export const StandardsFailed = observe({ watch: ["state:visit"] }, () => "failed");
