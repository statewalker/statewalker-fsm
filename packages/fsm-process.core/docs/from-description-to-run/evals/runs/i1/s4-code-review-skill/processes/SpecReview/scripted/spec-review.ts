type Call = { prompt: string; files: { write(p: string, c: Iterable<Uint8Array>): Promise<void> } };
export async function ReviewSpec(call: Call) {
  const text = "- (c) Looks wrong: \"retry 3 times on 5xx, with backoff\" — the diff retries without backoff.\n";
  await call.files.write("/spec.md", [new TextEncoder().encode(text)]);
  return { outputs: { specFindings: 1 }, summary: "1 finding" };
}
