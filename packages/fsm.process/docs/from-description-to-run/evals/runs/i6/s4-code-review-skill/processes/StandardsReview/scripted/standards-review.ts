// Stand-in of the Standards reviewer. Its judgments are a table keyed by the commit subjects it
// receives in `commits` (the fake repository's commits), standing for what a real reviewer reads in the diff.
type Call = { prompt: string; files: { write(p: string, c: Iterable<Uint8Array>): Promise<void> } };
const input = (prompt: string, name: string) => {
  const m = new RegExp("variable `" + name + "` = (.*?)(?: — |$)", "m").exec(prompt);
  return m ? JSON.parse(m[1]) : undefined;
};

const byCommit: Record<string, string[]> = {
  "Add slugify helper (#12)": [
    "- [hard] src/slugify.ts:1 `export default function slugify` — default export — CODING_STANDARDS.md rule 1: \"Use named exports only; no default exports.\"",
    "- [hard] src/slugify.ts:1 exported `slugify` has no JSDoc — CODING_STANDARDS.md rule 2: \"Every exported function has a JSDoc comment.\"",
  ],
  "Add maxLength option to slugify": [
    "- [hard] src/slugify.ts:1 `let calls = 0; … calls++` — module-level mutable state — CONTRIBUTING.md: \"Keep functions pure: no module-level mutable state.\"",
    "- [judgement] src/slugify.ts:2 parameter `n2` — possible Mysterious Name: it holds a maximum length; rename to `maxLength`.",
    "- [judgement] src/slugify.ts:2 `n2?: number` truncation option — possible Speculative Generality: no caller in the change uses it.",
  ],
};

export async function StandardsCheck(call: Call) {
  const commits = String(input(call.prompt, "commits") ?? "");
  const lines = Object.entries(byCommit).filter(([s]) => commits.includes(s)).flatMap(([, l]) => l);
  // The last commit's default export is still in the diff even when only that commit is reviewed.
  if (!commits.includes("Add slugify helper (#12)") && lines.length) lines.unshift(byCommit["Add slugify helper (#12)"][0]);
  const report = (lines.length ? lines : ["- No findings."]).join("\n") + "\n";
  await call.files.write("/report.md", [new TextEncoder().encode(report)]);
  const worst = lines.length ? "src/slugify.ts uses a default export (CODING_STANDARDS.md rule 1)" : "none";
  return { outputs: { findings: lines.length, worst }, summary: `${lines.length} standards findings` };
}
