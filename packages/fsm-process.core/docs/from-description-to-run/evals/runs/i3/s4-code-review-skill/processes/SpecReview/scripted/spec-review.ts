// Stand-in of CheckSpec: fails when the spec states no requirement (a heading only), as the prompt says;
// otherwise one finding on the fixture diff (paths/README.md).
type Call = { prompt: string; files: { write(p: string, c: Iterable<Uint8Array>): Promise<void> } };
const input = (prompt: string, name: string) => {
  const m = new RegExp("variable `" + name + "` = (.*?)(?: — |$)", "m").exec(prompt);
  return m ? JSON.parse(m[1]) : undefined;
};
export async function CheckSpec(call: Call) {
  const spec = String(input(call.prompt, "spec") ?? "");
  const requirements = spec.split("\n").filter((l) => l.trim() && !l.startsWith("#"));
  if (!requirements.length) throw new Error("The spec states no requirement to check the diff against.");
  const report = [
    "- **(a) partial**: \"Answer 429 with Retry-After when over the limit.\" The diff answers 429 without Retry-After.",
    "",
  ].join("\n");
  await call.files.write("/findings.md", [new TextEncoder().encode(report)]);
  return { outputs: { findingCount: 1, worst: "429 without Retry-After" }, summary: "1 finding" };
}
