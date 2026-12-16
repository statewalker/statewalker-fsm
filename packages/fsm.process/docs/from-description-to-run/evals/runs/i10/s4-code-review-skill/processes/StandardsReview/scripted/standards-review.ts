// Stand-in for StandardsCheck: the findings a reviewer makes on the fake's diff (src/discount.ts
// against CONTRIBUTING.md). Keyed by the repository's case folder: `miscount` returns an unusable
// count on its first try (the check sends it back), every other case answers right at once.
type Call = { prompt: string; inputs: Record<string, any>; files: { write(p: string, c: Iterable<Uint8Array>): Promise<void> } };

const REPORT = `- **hard**: \`src/discount.ts\` uses \`export default function apply_code\`: CONTRIBUTING.md rule 1, "Named exports only: no \`export default\`".
- **hard**: \`apply_code\` is snake_case: CONTRIBUTING.md rule 2, "Function and variable names are camelCase".
- **hard**: \`cart: any\`: CONTRIBUTING.md rule 3, "No \`any\`: give every value a type".
- **hard**: \`code == "SAVE10"\`: CONTRIBUTING.md rule 4, "Compare with \`===\`, never \`==\`".
- **judgement call**: possible Primitive Obsession: \`code: string\` stands in for a discount code, \`if (code == "SAVE10") return cartTotal(cart) * 0.9;\`.
`;

export async function StandardsCheck(call: Call) {
  const name = String(call.inputs.repo ?? "").replace(/\/+$/, "").split("/").pop();
  if (!name || name === "missing") throw new Error(`no git repository at ${call.inputs.repo}`);
  const resent = /## How the previous visit ended/.test(call.prompt);
  await call.files.write("/standards.md", [new TextEncoder().encode(REPORT)]);
  const findings = name === "miscount" && !resent ? "several" : 5;
  return { outputs: { findings, worst: "src/discount.ts uses a default export (CONTRIBUTING.md rule 1)" }, summary: `${findings} findings` };
}
