type Call = { prompt: string; files: { write(p: string, c: Iterable<Uint8Array>): Promise<void> } };
export async function ReviewStandards(call: Call) {
  const text = [
    "- **Hard** `src/user.ts` breaks CONTRIBUTING.md \"no magic numbers\": `retry(3)`.",
    "- Judgement call: possible **Duplicated Code** — the retry loop appears in `src/user.ts` and `src/order.ts`.",
    "",
  ].join("\n");
  await call.files.write("/standards.md", [new TextEncoder().encode(text)]);
  return { outputs: { standardsFindings: 2 }, summary: "2 findings" };
}
