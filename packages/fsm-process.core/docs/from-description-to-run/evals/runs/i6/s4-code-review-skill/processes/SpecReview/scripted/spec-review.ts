// Stand-in of the Spec reviewer. Its judgments depend on what the real reviewer also reads: the spec's
// lines (spec.text) and the commits in the diff (`commits`).
type Call = { prompt: string; files: { write(p: string, c: Iterable<Uint8Array>): Promise<void> } };
const input = (prompt: string, name: string) => {
  const m = new RegExp("variable `" + name + "` = (.*?)(?: — |$)", "m").exec(prompt);
  return m ? JSON.parse(m[1]) : undefined;
};

export async function SpecCheck(call: Call) {
  const spec = input(call.prompt, "spec") as { source?: string; text?: string } | undefined;
  const commits = String(input(call.prompt, "commits") ?? "");
  const text = spec?.text ?? "";
  const lines: string[] = [];
  if (/Leading and trailing '-' are trimmed/.test(text))
    lines.push("- [missing] \"Leading and trailing '-' are trimmed.\" — src/slugify.ts never trims dashes: `slugify(' a ')` returns `-a-`.");
  if (commits.includes("maxLength"))
    lines.push("- [scope creep] (not in the spec) — src/slugify.ts adds a second parameter that truncates the slug; the spec asks for `slugify(text)` only.");
  const report = (lines.length ? lines : ["- No findings."]).join("\n") + "\n";
  await call.files.write("/report.md", [new TextEncoder().encode(report)]);
  const worst = lines.length ? "leading and trailing '-' are not trimmed, as the spec requires" : "none";
  return { outputs: { findings: lines.length, worst }, summary: `${lines.length} spec findings (${spec?.source})` };
}
