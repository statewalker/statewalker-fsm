// StandardsReview's triggers. The report's line form is fixed by the prompt; the check reads that form.
import { observe } from "@statewalker/fsm.process/triggers";

const SMELLS = [
  "Mysterious Name", "Duplicated Code", "Feature Envy", "Data Clumps", "Primitive Obsession", "Repeated Switches",
  "Shotgun Surgery", "Divergent Change", "Speculative Generality", "Message Chains", "Middle Man", "Refused Bequest",
];
const NONE = "No findings.";
const flat = (s: unknown) => String(s ?? "").replace(/[`*_]/g, "").replace(/\s+/g, " ").trim();
const parse = (v: any) => (typeof v === "string" && "[{".includes(v.trim().charAt(0)) ? JSON.parse(v) : v);

// Problems as an array (P2 reads returned strings as events).
function problemsOf(text: string, worst: string, standards: string[]): string[] {
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  const p: string[] = [];
  if (!lines.length) return ["findings.md is empty: write the findings, or the single line No findings."];
  if (lines.length === 1 && flat(lines[0]) === NONE) return flat(worst).toLowerCase() === "none" ? [] : ["worst must be none when there are no findings"];
  for (const l of lines) {
    const m = /^- (hard|judgement): /.exec(l);
    if (!m) { p.push(`line "${l.slice(0, 60)}" must start with "- hard: " or "- judgement: "`); continue; }
    const smell = /possible ([A-Z][a-z]+(?: [A-Z][a-z]+)?)/.exec(l)?.[1];
    if (smell && !SMELLS.includes(smell)) p.push(`"possible ${smell}" is not a baseline smell`);
    if (smell && m[1] === "hard") p.push(`a baseline smell (possible ${smell}) is always a judgement call, never hard`);
    if (m[1] === "hard" && !standards.some((f) => l.includes(`(${f}:`))) p.push(`hard line "${l.slice(0, 60)}" must cite its standard as (<standards file>: <rule>), the file one of ${standards.join(", ") || "none: only baseline smells, which are judgement calls"}`);
  }
  if (!lines.some((l) => flat(l) === flat(worst) || flat(l) === flat(`- ${worst}`))) p.push("worst must copy one line of findings.md exactly");
  return p;
}

export const Review = observe({ watch: ["file:/findings.md", "var:worst", "var:standardsFiles", "var:tries"] }, (d) => {
  const standards = (parse(d.get("var:standardsFiles")) ?? []) as string[];
  const problems = problemsOf(String(d.get("file:/findings.md") ?? ""), String(d.get("var:worst") ?? ""), standards);
  if (!problems.length) return { event: "reviewed", assign: { tries: 0 } };
  const tries = Number(d.get("var:tries") ?? 0) + 1;
  const reason = `Check: ${problems.join("; ")}.`;
  return tries >= 3 ? { event: "checkFailed", facts: { reason } } : { event: "revise", facts: { reason }, assign: { tries } };
});

// checkFailed is no failure of the child: route it here to fail the parent.
export const GiveUp = observe({ watch: ["state:visit"] }, () => "failed");
export const Publish = observe({ watch: ["var:published"] }, (d) => (d.get("var:published") ? "published" : undefined));
