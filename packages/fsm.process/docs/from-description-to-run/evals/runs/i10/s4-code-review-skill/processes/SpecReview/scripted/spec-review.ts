// Stand-in for SpecCheck: the findings a reviewer makes comparing the fake's diff with the spec it
// is given. Keyed by the repository's case folder: `specbound` keeps returning a count that is not a
// whole number, so the check reaches its bound.
type Call = { prompt: string; inputs: Record<string, any>; files: { write(p: string, c: Iterable<Uint8Array>): Promise<void> } };

export async function SpecCheck(call: Call) {
  const name = String(call.inputs.repo ?? "").replace(/\/+$/, "").split("/").pop();
  if (!name || name === "missing") throw new Error(`no git repository at ${call.inputs.repo}`);
  const spec = String(call.inputs.specText ?? "");
  const lines: string[] = [];
  if (/case-insensitive/.test(spec)) lines.push('- (a) missing: "Codes are case-insensitive: save10 works too." `code == "SAVE10"` matches only upper case.');
  if (/InvalidCodeError/.test(spec)) lines.push('- (c) wrong: "An unknown code throws an InvalidCodeError." An unknown code returns the full total instead.');
  lines.push('- (b) scope creep: `SAVE20` and `logCode` are not in the spec.');
  await call.files.write("/spec-review.md", [new TextEncoder().encode(lines.join("\n") + "\n")]);
  const findings = name === "specbound" ? "-1" : lines.length;
  return { outputs: { findings, worst: "an unknown code returns the full total instead of throwing InvalidCodeError" }, summary: `${findings} findings` };
}
