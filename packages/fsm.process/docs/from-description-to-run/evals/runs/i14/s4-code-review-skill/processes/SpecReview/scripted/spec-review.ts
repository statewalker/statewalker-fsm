// Stand-in of the Spec sub-agent: its findings per repository case (the last segment of `repo`) and spec.
type Call = { prompt: string; inputs: Record<string, any>; files: { write(p: string, c: Iterable<Uint8Array>): Promise<void> } };
const enc = (s: string) => [new TextEncoder().encode(s)];
const caseOf = (repo: unknown) => String(repo ?? "").replace(/\/+$/, "").split("/").pop() ?? "";

type Findings = { a: string[]; b: string[]; c: string[] };
const TABLE: Record<string, Findings> = {
  issue: {
    a: ["- \"A field containing a quote has the quote doubled.\": src/csv.js quotes fields with commas but never doubles a quote inside a field"],
    b: ["- \"(not in the spec)\": src/csv.js keeps the last export in `lastExport`, which nothing asked for"],
    c: [],
  },
  file: { a: [], b: [], c: ["- \"A call over the limit throws a `RateLimitError`.\": src/limit.js throws the string \"rate limited\", not a `RateLimitError`"] },
  none: { a: [], b: [], c: [] },
};
const FLAVOR: Record<string, string> = { smelly: "issue", "specreview-loop": "issue", "review-crash": "issue", "stdreview-loop": "issue" };

export async function ReviewSpec(call: Call) {
  const c = caseOf(call.inputs.repo);
  const sentBack = /## How the previous visit ended\n\n/.test(call.prompt);
  const f = TABLE[FLAVOR[c] ?? c] ?? TABLE.none;
  // smelly: drops the quote of one finding once; specreview-loop: every time
  const unquote = c === "specreview-loop" || (c === "smelly" && !sentBack);
  const a = unquote ? f.a.map((l) => l.replace(/^- "[^"]*": /, "- ")) : f.a;
  const block = (h: string, ls: string[]) => `${h}\n${ls.length ? ls.join("\n") : "None."}\n`;
  const text = [block("### (a) Missing or partial", a), block("### (b) Scope creep", f.b), block("### (c) Looks wrong", f.c)].join("\n");
  await call.files.write("/spec-review.md", enc(`# Spec review (${call.inputs.specSource})\n\n${text}`));
  const all = [...a, ...f.b, ...f.c];
  const worst = all.length ? all[0].replace(/^- ("[^"]*": )?/, "") : "none";
  return { outputs: { findingCount: all.length, worst }, summary: `${all.length} findings.` };
}
