// Stand-in of the Standards sub-agent: its findings per repository case (the last segment of `repo`).
type Call = { prompt: string; inputs: Record<string, any>; files: { write(p: string, c: Iterable<Uint8Array>): Promise<void> } };
const enc = (s: string) => [new TextEncoder().encode(s)];
const caseOf = (repo: unknown) => String(repo ?? "").replace(/\/+$/, "").split("/").pop() ?? "";

const CSV = [
  "- [hard] src/csv.js: `export default function csv` is a default export (CONTRIBUTING.md: No default exports: every module uses named exports)",
  "- [hard] src/csv.js: `let lastExport = null;` is module-level mutable state (docs/CODING_STANDARDS.md: 3. No module-level mutable state)",
  "- [judgement] possible Duplicated Code: src/csv.js: `csv` and `csvWithHeader` repeat the same row loop — `out.push(row.map((f) => …).join(\",\"))` → extract a `formatCsvRow` both call",
];
const TABLE: Record<string, string[]> = {
  issue: CSV,
  file: [
    "- [hard] src/limit.js: `throw \"rate limited\"` throws a string (docs/CODING_STANDARDS.md: 2. Errors are thrown as `Error` subclasses, never strings)",
    "- [hard] src/limit.js: the exported `limiter` has no JSDoc comment (docs/CODING_STANDARDS.md: 1. Every exported function has a JSDoc comment)",
  ],
  none: [
    "- [hard] src/report.js: the exported `fmt` has no JSDoc comment (docs/CODING_STANDARDS.md: 1. Every exported function has a JSDoc comment)",
    "- [judgement] possible Mysterious Name: src/report.js: `fmt` does not say it formats many rows — `export function fmt(rows)` → rename to `formatRows`",
  ],
};
const FLAVOR: Record<string, string> = { smelly: "issue", "stdreview-loop": "issue", "specreview-loop": "issue", "std-loop": "issue", "spec-loop": "issue", "pin-loop": "issue", "review-crash": "issue" };

export async function ReviewStandards(call: Call) {
  const c = caseOf(call.inputs.repo);
  // review-crash: the agent stops before writing its report (a required output left unwritten)
  if (c === "review-crash") return { outputs: {}, summary: "Stopped." };
  const sentBack = /## How the previous visit ended\n\n/.test(call.prompt);
  let lines = TABLE[FLAVOR[c] ?? c] ?? [];
  // smelly: tags the smell [hard] once; stdreview-loop: every time
  if (c === "stdreview-loop" || (c === "smelly" && !sentBack))
    lines = lines.map((l) => l.replace("[judgement] possible Duplicated Code", "[hard] Duplicated Code"));
  const text = `# Standards review\n\n${lines.length ? lines.join("\n") : "No findings."}\n`;
  await call.files.write("/standards.md", enc(text));
  const worst = lines.length ? lines[0].replace(/^- \[\w+\]\s*/, "").replace(/\s*\(.*$/, "") : "none";
  return { outputs: { findingCount: lines.length, worst }, summary: `${lines.length} findings.` };
}
