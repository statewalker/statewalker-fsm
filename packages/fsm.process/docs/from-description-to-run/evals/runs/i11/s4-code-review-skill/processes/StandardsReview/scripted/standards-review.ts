// Stand-in for StandardsCheck: its judgments per fake repository (the folder name of `repo`).
// nospec: tags a smell [hard] on the first try (wrong once); stubborn: always does (reaches the bound).
type Call = { prompt: string; inputs: Record<string, any>; files: { write(p: string, c: Iterable<Uint8Array>): Promise<void> } };
const enc = (s: string) => [new TextEncoder().encode(s)];

const TABLE: Record<string, { lines: string[]; worst: string; wrongOnce?: string; alwaysWrong?: string }> = {
  issue: {
    lines: [
      '- [hard] src/cart.ts: `calc2` turns cents into a float total (CONTRIBUTING.md: "Money is held in integer cents, never in floating-point numbers")',
      '- [hard] src/codes.ts: `throw "unknown code"` throws a plain string (CONTRIBUTING.md: "Errors are thrown as `CartError`")',
      '- [hard] src/codes.ts: `percentFor` has no unit test in test/ (CONTRIBUTING.md: "Every exported function has a unit test")',
      "- [judgement] src/cart.ts: possible Mysterious Name: `export function calc2(items: Item[], pct: number)`",
    ],
    worst: "src/cart.ts holds money as a float in calc2, against the integer-cents rule",
  },
  docspec: {
    lines: [
      '- [hard] src/export.ts: `exportOrders` does I/O but is not async (CODING_STANDARDS.md: "Functions that do I/O are async")',
      '- [hard] src/export.ts: abbreviations `fmt` and `ord` (CODING_STANDARDS.md: "Names are full words")',
    ],
    worst: "exportOrders does synchronous I/O against the async I/O rule",
  },
  nospec: {
    lines: ["- [judgement] src/greet.ts: possible Feature Envy: `label(u: User)` reads only User's fields"],
    worst: "possible Feature Envy in label",
    wrongOnce: "- [hard] src/greet.ts: Feature Envy: `label(u: User)` reads only User's fields",
  },
  stubborn: {
    lines: [],
    worst: "possible Feature Envy in report",
    alwaysWrong: "- [hard] src/report.ts: Feature Envy: `report(inv: Invoice)` works on Invoice's data",
  },
};

export async function StandardsCheck(call: Call) {
  const key = String(call.inputs.repo ?? "").split("/").filter(Boolean).pop() ?? "";
  const row = TABLE[key];
  if (!row) throw new Error(`${call.inputs.repo} cannot be read`);
  const sentBack = /## How the previous visit ended/.test(call.prompt);
  const lines = row.alwaysWrong ? [row.alwaysWrong] : row.wrongOnce && !sentBack ? [row.wrongOnce] : row.lines;
  await call.files.write("/standards.md", enc(lines.length ? lines.join("\n") + "\n" : "No findings.\n"));
  return { outputs: { worstFinding: row.worst }, summary: `${lines.length} findings` };
}
