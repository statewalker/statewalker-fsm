// StandardsReview's triggers: the report's format check (smells are never hard violations), bounded by visits.
import { observe } from "@statewalker/fsm.process/triggers";

const SMELLS = ["Mysterious Name", "Duplicated Code", "Feature Envy", "Data Clumps", "Primitive Obsession", "Repeated Switches",
  "Shotgun Surgery", "Divergent Change", "Speculative Generality", "Message Chains", "Middle Man", "Refused Bequest"];
const problemsOf = (text: string, count: unknown, worst: unknown) => {
  const lines = text.split("\n").filter((l) => /^\s*[-*]\s/.test(l));
  const out: string[] = [];
  for (const l of lines) {
    const m = /^\s*[-*]\s+\[(hard|judgement)\]\s*(.*)$/i.exec(l);
    if (!m) { out.push(`a finding line must start with "- [hard]" or "- [judgement]": ${l.trim().slice(0, 80)}`); continue; }
    const body = m[2].replace(/[*_`]/g, "");
    const smell = SMELLS.find((s) => new RegExp(`^(possible\\s+)?${s}\\b`, "i").test(body));
    if (m[1].toLowerCase() === "hard" && (smell || /^possible\b/i.test(body)))
      out.push(`baseline smell ${smell ?? body.split(":")[0]} is tagged [hard]: a baseline smell is always a [judgement] call ("possible ${smell ?? "<Smell>"}")`);
  }
  if (Number(String(count).replace(/["'\s]/g, "")) !== lines.length) out.push(`findingCount must be the number of finding lines (${lines.length})`);
  if (!String(worst ?? "").trim()) out.push(`worst must name the worst finding, or none`);
  return out;
};

export const ReviewStandards = observe(
  { watch: ["file:/standards.md", "var:findingCount", "var:worst", "state:visit"] },
  (d) => {
    const problems = problemsOf(String(d.get("file:/standards.md") ?? ""), d.get("var:findingCount"), d.get("var:worst"));
    if (!problems.length) return "reviewed";
    const reason = `Check: ${problems.join("; ")}.`;
    return (d.get("state:visit") as number) >= 3 ? { event: "checkFailed", facts: { reason } } : { event: "retry", facts: { reason } };
  },
);

export const TimedOutStandards = observe({ watch: ["state:visit"] }, () => "failed");

export const PublishStandards = observe({ watch: ["var:published"] }, (d) => (d.get("var:published") ? "published" : undefined));
