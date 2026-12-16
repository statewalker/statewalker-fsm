// Scripted stand-in for CheckSpec. Its findings are a table keyed by the spec it reads (the judgment a
// real reviewer makes against that spec).
type Call = {
  prompt: string;
  inputs: Record<string, any>;
  files: { write(p: string, c: Iterable<Uint8Array>): Promise<void> };
};
const enc = (s: string) => [new TextEncoder().encode(s)];

const FINDINGS: [RegExp, string][] = [
  [/Rate-limit login/, "(a) missing: \"The counter resets after 15 minutes.\" — the counter in src/rate-limit.ts never resets"],
  [/Rate-limit login/, "(c) looks wrong: \"reject further attempts with HTTP 429\" — the code throws a string, no 429"],
  [/CSV export/, "(a) missing: \"Columns: id, customer, total, createdAt.\" — createdAt is not exported"],
  [/CSV export/, "(a) missing: \"Only admins may export.\" — no permission check"],
  [/Dark mode/, "(a) missing: \"The default follows prefers-color-scheme.\" — no default is read"],
];

export async function CheckSpec(call: Call) {
  const spec = String(call.inputs.spec ?? "");
  const found = FINDINGS.filter(([k]) => k.test(spec)).map(([, f]) => f);
  const report = found.map((f) => `- ${f}`).join("\n") || "No findings: the diff does what the spec asks.";
  await call.files.write("/spec-review.md", enc(`${report}\n`));
  return { outputs: { findings: found.length, worst: found[0] ?? "none" }, summary: `${found.length} findings` };
}
