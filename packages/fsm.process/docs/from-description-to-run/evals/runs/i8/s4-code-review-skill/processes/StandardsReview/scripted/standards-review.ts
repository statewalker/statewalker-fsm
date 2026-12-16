// Scripted stand-in for CheckStandards. Its findings are a table keyed by the commits it reads (the
// judgment a real reviewer makes on that diff). On the dark-mode-only change it first writes a report
// far over the 400-word brief, and a short one once told.
type Call = {
  prompt: string;
  inputs: Record<string, any>;
  files: { write(p: string, c: Iterable<Uint8Array>): Promise<void> };
};
const enc = (s: string) => [new TextEncoder().encode(s)];

const FINDINGS: [RegExp, string][] = [
  [/rate limit/, "**src/rate-limit.ts**: hard violation of CONTRIBUTING.md rule 1 (\"Use named exports only\"): `export default function check`"],
  [/rate limit/, "**src/rate-limit.ts**: hard violation of CONTRIBUTING.md rule 4 (\"Errors are thrown as `AppError`\"): `throw \"too many attempts\"`"],
  [/rate limit/, "**src/rate-limit.ts**: possible Mysterious Name (judgement call): `check` does not say it counts and limits attempts"],
  [/CSV export/, "**src/export.ts**: hard violation of docs/style-guide.md (\"Money is a `Money` value, never a bare number\"): `total: number`"],
  [/dark mode/, "**src/theme.ts**: possible Primitive Obsession (judgement call): the theme is the strings \"dark\"/\"light\""],
];

export async function CheckStandards(call: Call) {
  const commits = String(call.inputs.commits ?? "");
  const told = /## How the previous visit ended/.test(call.prompt);
  const found = FINDINGS.filter(([k]) => k.test(commits)).map(([, f]) => f);
  let report = found.map((f) => `- ${f}`).join("\n") || "No findings.";
  if (!/rate limit|CSV export/.test(commits) && !told)
    report += `\n\n${"The toggle reads and writes the theme in several places. ".repeat(60)}`;
  await call.files.write("/standards.md", enc(`${report}\n`));
  const worst = found.length ? found[0].replace(/\*\*/g, "").replace(/\.$/, "") : "none";
  return { outputs: { findings: found.length, worst }, summary: `${found.length} findings` };
}
