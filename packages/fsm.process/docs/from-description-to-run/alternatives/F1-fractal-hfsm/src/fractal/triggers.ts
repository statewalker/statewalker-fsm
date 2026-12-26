// Fractal's triggers: the code checks of each agent's work (hard only for what is certain: unparseable files,
// missing outputs, contract errors the code proves; lines starting "advisory:" never send work back at the bound),
// and the routes of the loop (contract change → Revise, convergence → Merge, final faults → the parts).
import { observe } from "@statewalker/fsm.process/triggers";
import { roughProblems, parse, list } from "../lib/f1.ts";

const text = (v: unknown): string => (typeof v === "string" ? v : v && typeof v === "object" && "content" in (v as any) ? String((v as any).content) : "");
const brief = (ps: string[]) => (ps.length > 8 ? [...ps.slice(0, 8), `and ${ps.length - 8} more`] : ps);
/** Bounded: 3 tries; at the bound advisory problems alone go on; others end checkFailed. */
function bounded(problems: string[], tries: unknown, counter: string, ok: string, okAssign: Record<string, unknown> = {}) {
  if (!problems.length) return { event: ok, assign: { [counter]: 0, ...okAssign } };
  const n = Number(tries ?? 0) + 1;
  if (n >= 3 && problems.every((p) => p.startsWith("advisory:"))) return { event: ok, assign: { [counter]: 0, advisoriesAtBound: problems, ...okAssign } };
  const reason = `Check: ${brief(problems).join("; ")}.`;
  return n >= 3 ? { event: "checkFailed", facts: { reason } } : { event: "revise", facts: { reason }, assign: { [counter]: n } };
}

export const Setup = observe({ watch: ["var:ready"] }, (d) => (d.get("var:ready") === true ? "ready" : undefined));

export const Questions = observe({ watch: ["file:/source.md", "file:/questions.json", "var:triesQuestions"] }, (d) => {
  const q = parse(d.get("file:/questions.json"));
  const problems = [
    ...(text(d.get("file:/source.md")).trim() ? [] : ["source.md is empty: copy the source there (cp)"]),
    ...(q && Array.isArray(q.questions) ? [] : ['questions.json is not { "questions": [...] }']),
  ];
  if (problems.length) return bounded(problems, d.get("var:triesQuestions"), "triesQuestions", "clear");
  return list(q.questions).length ? "ask" : "clear";
});

/** The skeleton tool's summary: its CONTRACT, VALIDATE and STATIC lines are the code's findings on the contracts. */
function skeletonProblems(summary: string): string[] {
  if (!summary.trim()) return ["logs/skeleton/summary.txt is missing: run node tools/skeleton.mjs <fsmCli> <checkScript>"];
  return summary.split("\n").filter((l) => /^(CONTRACT|VALIDATE|STATIC) /.test(l));
}
const roughCheck = (d: any) => {
  const rough = parse(d.get("file:/rough.json"));
  const code = roughProblems(rough);
  const tool = skeletonProblems(text(d.get("file:/logs/skeleton/summary.txt")));
  // The tool's lines repeat the code's own; the tool adds validate and the static check of the skeleton.
  return [...code, ...tool.filter((l) => !l.startsWith("CONTRACT "))];
};
export const Rough = observe({ watch: ["file:/rough.json", "file:/logs/skeleton/summary.txt", "var:triesRough"] }, (d) => bounded(roughCheck(d), d.get("var:triesRough"), "triesRough", "drafted"));
export const Revise = observe({ watch: ["file:/rough.json", "file:/revision.json", "file:/logs/skeleton/summary.txt", "var:triesRevise"] }, (d) => {
  const rev = parse(d.get("file:/revision.json"));
  const problems = [...roughCheck(d), ...(rev && Array.isArray(rev.decisions) ? [] : ['revision.json is not { "decisions": [...] }'])];
  return bounded(problems, d.get("var:triesRevise"), "triesRevise", "revised");
});
export const Slice = observe({ watch: ["var:items", "var:round"] }, (d) => (Array.isArray(d.get("var:items")) ? "sliced" : undefined));
export const Gather = observe({ watch: ["var:decision"] }, (d) => (d.get("var:decision") === "change" ? "contractChange" : d.get("var:decision") === "converged" ? "converged" : undefined));
export const Merge = observe({ watch: ["var:merged"] }, (d) => (Number(d.get("var:merged") ?? 0) > 0 ? "merged" : undefined));
export const Check = observe({ watch: ["file:/out/logs/check/summary.txt", "var:triesCheck"] }, (d) =>
  bounded(/^static: /m.test(text(d.get("file:/out/logs/check/summary.txt"))) ? [] : ["out/logs/check/summary.txt holds no static: line: run bash tools/final-check.sh <fsmCli> <checkScript>"], d.get("var:triesCheck"), "triesCheck", "checked"),
);
export const Verify = observe({ watch: ["var:verdict"] }, (d) => (d.get("var:verdict") === "fault" ? "fault" : d.get("var:verdict") ? "verified" : undefined));
export const Report = observe({ watch: ["file:/out/RESULT.md", "file:/out/MAPPING.md", "file:/out/logs/mapping.txt", "file:/out/logs/check/summary.txt", "var:exportedTo", "var:triesReport"] }, (d) => {
  const result = text(d.get("file:/out/RESULT.md"));
  const st = /^static: .*$/m.exec(text(d.get("file:/out/logs/check/summary.txt")))?.[0];
  const problems = [
    ...(text(d.get("file:/out/MAPPING.md")).trim() ? [] : ["out/MAPPING.md is missing"]),
    ...(result.trim() ? [] : ["out/RESULT.md is missing"]),
    ...(st && result.trim() && !result.includes(st.slice(0, 40)) ? [`RESULT.md does not quote the final check's line "${st.slice(0, 80)}"`] : []),
    ...(["## Restarts", "## Hierarchy", "## Verification"].filter((h) => result.trim() && !result.includes(h)).map((h) => `RESULT.md has no section ${h}`)),
    ...(/MAPPING\.md: ok/.test(text(d.get("file:/out/logs/mapping.txt"))) ? [] : ["advisory: out/logs/mapping.txt does not say MAPPING.md: ok: run the mapping check and fix MAPPING.md"]),
    ...(d.get("var:exportedTo") ? [] : ["exportedTo is not set: copy out/ to the target and return its path"]),
  ];
  return bounded(problems, d.get("var:triesReport"), "triesReport", "reported");
});
