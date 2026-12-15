// Stand-in of StandardsCheck: a report that cites the first standards source and names one baseline smell.
type Call = { prompt: string; files: { write(p: string, c: Iterable<Uint8Array>): Promise<void> } };
const input = (prompt: string, name: string) => {
  const m = new RegExp("variable `" + name + "` = (.*?)(?: — |$)", "m").exec(prompt);
  return m ? JSON.parse(m[1]) : undefined;
};

export async function StandardsCheck(call: Call) {
  const sources = String(input(call.prompt, "standardsSources") ?? "none").split("\n").filter((s) => s && s !== "none");
  const first = sources[0];
  const lines = [
    "### Hard violations (documented standards)",
    first ? `- ${first}: the diff breaks a rule documented there (cited by file and rule).` : "- none: the repo documents no standards.",
    "",
    "### Judgement calls (smell baseline)",
    "- possible Primitive Obsession: a bare number stands in for a domain limit.",
    "",
  ];
  await call.files.write("/report.md", [new TextEncoder().encode(lines.join("\n"))]);
  const findings = first ? 2 : 1;
  const worst = first ? `${first} rule broken` : "possible Primitive Obsession";
  return { outputs: { findings, worst }, summary: `${findings} findings.` };
}
