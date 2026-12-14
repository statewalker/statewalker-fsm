// Scripted stand-in of the Spec sub-agent. It decides from its input only: a specSource that
// names a missing file ("missing" in it) cannot be read, so the sub-agent fails.
type Call = { prompt: string; files: { write(p: string, c: Iterable<Uint8Array>): Promise<void> } };
const input = (prompt: string, name: string) => {
  const m = new RegExp("variable `" + name + "` = (.*?)(?: — |$)", "m").exec(prompt);
  return m ? JSON.parse(m[1]) : undefined;
};

export async function SpecCheck(call: Call) {
  const spec = String(input(call.prompt, "specSource") ?? "");
  if (spec.includes("missing")) throw new Error(`the spec ${spec} cannot be read`);
  const report = [
    `Spec: ${spec}`,
    "- (a) Missing: \"Retries back off exponentially\": the diff retries at a fixed interval.",
    "",
  ].join("\n");
  await call.files.write("/review.md", [new TextEncoder().encode(report)]);
  return { outputs: { findingCount: 1, worst: "no exponential back-off" }, summary: "1 finding" };
}
