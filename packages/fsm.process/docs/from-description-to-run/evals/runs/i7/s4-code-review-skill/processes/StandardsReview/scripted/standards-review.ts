// Stand-in of StandardsCheck: the judgment a real reviewer makes on the fake repository's commits,
// held in a table keyed by the commit messages it reads in `commits`.
type Call = { prompt: string; files: { write(p: string, c: Iterable<Uint8Array>): Promise<void> } };
const enc = (s: string) => [new TextEncoder().encode(s)];
const input = (prompt: string, name: string) => {
  const line = new RegExp("^- variable `" + name + "` = (.*)$", "m").exec(prompt)?.[1] ?? "";
  for (let end = line.length; end > 0; end = line.lastIndexOf(" — ", end - 1))
    try { return JSON.parse(line.slice(0, end)); } catch {}
  return undefined;
};

const FINDINGS: Record<string, { violations: string[]; smells: string[] }> = {
  "Add rate limiter": {
    violations: [
      '`src/limiter.ts` (hunk `export default function doIt(`): breaks "Use named exports only; no default exports" (CONTRIBUTING.md). Hard violation.',
      '`src/limiter.ts` (hunk `console.log("limited")`): breaks "No console.log in src/" (CONTRIBUTING.md). Hard violation.',
    ],
    smells: ['`src/limiter.ts` (hunk `function doIt(`): possible Mysterious Name. Judgement call. → rename to `createLimiter`'],
  },
  "Tidy logging": { violations: [], smells: [] },
  "Add retry wrapper": {
    violations: ['`src/retry.ts` (hunk `retry<T>(fn: () => Promise<T>, n: number`): breaks "Every exported function has a JSDoc comment" (CONTRIBUTING.md). Hard violation.'],
    smells: ['`src/retry.ts` (hunk `jitter?: boolean; backoff?: "linear" | "exp"`): possible Speculative Generality. Judgement call. → delete the unused options'],
  },
};

export async function StandardsCheck(call: Call) {
  const attempt = input(call.prompt, "attempt") ?? 1;
  const lines = String(input(call.prompt, "commits") ?? "").split("\n").filter(Boolean);
  const hits = Object.entries(FINDINGS).filter(([m]) => lines.some((l) => l.includes(m))).map(([, f]) => f);
  const violations = hits.flatMap((h) => h.violations);
  const smells = hits.flatMap((h) => h.smells);
  const list = (xs: string[]) => (xs.length ? xs.map((x) => `- ${x}`) : ["- none"]);
  let report = ["### Violations", ...list(violations), "### Smells", ...list(smells)].join("\n") + "\n";
  // A one-commit diff: the first attempt quotes the whole hunk, over the limit (the loop's case).
  if (lines.length === 1 && attempt === 1) report += "\n" + "The whole hunk, quoted line by line for context. ".repeat(60) + "\n";
  await call.files.write("/report.md", enc(report));
  const all = [...violations, ...smells];
  return {
    outputs: { reviewedAttempt: attempt, findingCount: all.length, worst: violations[0]?.replace(/\. Hard violation\.$/, "") ?? smells[0] ?? "none" },
    summary: `${all.length} findings.`,
  };
}
