// Stand-in for ReviewStandards: conclusions keyed by the commit subjects it is given (the real
// agent reads the same commits). "audit logging" gets a report over the word limit on the first
// try; "cache layer" gets one on every try.
type Call = { prompt: string; inputs: Record<string, any>; files: { write(p: string, c: Iterable<Uint8Array>): Promise<void> } };
const enc = (s: string) => [new TextEncoder().encode(s)];
const padding = (n: number) => Array.from({ length: n }, (_, i) => `word${i}`).join(" ");

const TABLE: Record<string, { lines: string[]; worst: string }> = {
  "login form": {
    lines: [
      "- **src/login.ts**: hard: `export default function doIt` breaks CONTRIBUTING.md \"No default exports\".",
      "- **src/login.ts**: hard: the inline string \"Invalid credentials\" breaks CONTRIBUTING.md \"Keep user-facing strings in src/messages.ts\".",
      "- **src/login.ts**: judgement: possible Mysterious Name: `doIt`, `check`.",
    ],
    worst: "src/login.ts uses a default export (CONTRIBUTING.md: No default exports)",
  },
};
const DEFAULT = {
  lines: ["- **src**: judgement: possible Data Clumps: the same parameters travel together."],
  worst: "possible Data Clumps in the new functions",
};

export async function ReviewStandards(call: Call) {
  const commits = String(call.inputs.commits ?? "");
  const again = /## How the previous visit ended/.test(call.prompt);
  const key = Object.keys(TABLE).find((k) => commits.toLowerCase().includes(k));
  const entry = key ? TABLE[key] : DEFAULT;
  const wordy = /cache layer/i.test(commits) || (/audit logging/i.test(commits) && !again);
  const body = [...entry.lines, ...(wordy ? ["", padding(420)] : []), ...(again ? ["", "(Shortened to the brief.)"] : [])].join("\n");
  await call.files.write("/standards-review.md", enc(body + "\n"));
  return { outputs: { findings: entry.lines.length, worst: entry.worst }, summary: wordy ? "too long" : "report" };
}
