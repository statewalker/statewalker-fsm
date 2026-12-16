// Stand-in of SpecCheck: quotes the spec's last requirement as missing. An empty spec cannot be
// checked: it throws, as the real agent fails by writing nothing.
type Call = { prompt: string; files: { write(p: string, c: Iterable<Uint8Array>): Promise<void> } };
const input = (prompt: string, name: string) => {
  const m = new RegExp("variable `" + name + "` = (.*?)(?: — |$)", "m").exec(prompt);
  return m ? JSON.parse(m[1]) : undefined;
};

export async function SpecCheck(call: Call) {
  const spec = String(input(call.prompt, "spec") ?? "");
  const reqs = spec.split("\n").filter((l) => /^\s*[-*]\s+/.test(l)).map((l) => l.replace(/^\s*[-*]\s+/, "").trim());
  if (!spec.trim() || !reqs.length) throw new Error("The spec is empty: nothing to check the diff against.");
  const missing = reqs[reqs.length - 1];
  const lines = [
    "### (a) Missing or partial",
    `- > ${missing}`,
    "  Not found in the diff.",
    "",
    "### (b) Scope creep",
    "- none",
    "",
    "### (c) Implemented but looks wrong",
    "- none",
    "",
  ];
  await call.files.write("/report.md", [new TextEncoder().encode(lines.join("\n"))]);
  return { outputs: { findings: 1, worst: `missing: ${missing}` }, summary: "1 finding." };
}
