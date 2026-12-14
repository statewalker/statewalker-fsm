// Scripted stand-in of the Standards sub-agent: a fixed report with one hard violation and one smell.
type Call = { prompt: string; files: { write(p: string, c: Iterable<Uint8Array>): Promise<void> } };

export async function StandardsCheck(call: Call) {
  const report = [
    "- **Hard** `src/upload.ts` +12: `catch (e) {}` swallows the error. CONTRIBUTING.md: \"Never swallow errors.\"",
    "- **Judgement** possible Primitive Obsession, `src/upload.ts` +30: `retries: string` stands for a retry policy.",
    "",
  ].join("\n");
  await call.files.write("/review.md", [new TextEncoder().encode(report)]);
  return { outputs: { findingCount: 2, worst: "src/upload.ts swallows errors (CONTRIBUTING.md)" }, summary: "2 findings" };
}
