// Stand-in for SpecCheck: its judgments per fake repository (the folder name of `repo`).
type Call = { prompt: string; inputs: Record<string, any>; files: { write(p: string, c: Iterable<Uint8Array>): Promise<void> } };
const enc = (s: string) => [new TextEncoder().encode(s)];

const TABLE: Record<string, { a: string[]; b: string[]; c: string[]; worst: string }> = {
  issue: {
    a: ['- "The receipt shows the discount as its own line": no receipt change in the diff', '- "A cart accepts one discount code": no code is applied to a cart, only looked up'],
    b: [],
    c: ['- "rounded to whole cents": `calc2` returns a float, never rounded', '- "An unknown code is rejected with a `CartError`": `percentFor` throws a string'],
    worst: "the discount is not rounded to whole cents",
  },
  docspec: {
    a: ['- "Customers whose name contains a comma are quoted": no quoting'],
    b: ["- `console.log` of the export count was not asked for"],
    c: [],
    worst: "customer names with commas are not quoted",
  },
  nospec: {
    a: [],
    b: ["- `label()` was not asked for"],
    c: [],
    worst: "label() is scope creep",
  },
};

export async function SpecCheck(call: Call) {
  const key = String(call.inputs.repo ?? "").split("/").filter(Boolean).pop() ?? "";
  const row = TABLE[key];
  if (!row) throw new Error(`${call.inputs.repo} cannot be read`);
  const part = (h: string, l: string[]) => `${h}\n\n${l.length ? l.join("\n") : "None."}\n`;
  const text = [
    part("### (a) Missing or partial", row.a),
    part("### (b) Not asked for", row.b),
    part("### (c) Implemented wrongly", row.c),
  ].join("\n");
  await call.files.write("/spec-review.md", enc(text));
  return { outputs: { worstFinding: row.worst }, summary: "spec reviewed" };
}
