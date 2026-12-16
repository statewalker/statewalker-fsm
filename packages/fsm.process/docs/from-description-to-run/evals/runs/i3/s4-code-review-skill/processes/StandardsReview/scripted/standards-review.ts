// Stand-in of CheckStandards: two findings on the fixture diff (paths/README.md).
type Call = { prompt: string; files: { write(p: string, c: Iterable<Uint8Array>): Promise<void> } };
export async function CheckStandards(call: Call) {
  const report = [
    "- **Hard** `src/limiter.ts`: default export, against docs/CODING_STANDARDS.md \"no default exports\".",
    "- **Judgement call**: possible Primitive Obsession, `clientId: string` stands for a client identity.",
    "",
  ].join("\n");
  await call.files.write("/findings.md", [new TextEncoder().encode(report)]);
  return { outputs: { findingCount: 2, worst: "default export in src/limiter.ts (CODING_STANDARDS.md)" }, summary: "2 findings" };
}
