// SpecReview's stand-in: judgments keyed by the repository's last path segment. A case may misquote the spec on the
// first try (quoting it right after the check's reason), or always.
import table from "./spec.json";

type Call = { prompt: string; inputs: Record<string, any>; files: { write(p: string, c: Iterable<Uint8Array>): Promise<void> } };
type Case = { lines: string[]; worst: number; firstTryQuote?: string; alwaysQuote?: string };
const enc = (s: string) => [new TextEncoder().encode(s)];

export async function Review(call: Call) {
  const name = String(call.inputs.repo ?? "").replace(/\/+$/, "").split("/").pop() ?? "";
  const c = (table as Record<string, Case>)[name];
  if (!c) throw new Error(`${call.inputs.diffCommand} failed: no such repository`);
  const reason = /## How the previous visit ended\n\n(.*)/.exec(call.prompt)?.[1];
  const wrong = c.alwaysQuote ?? (reason?.startsWith("Check:") ? undefined : c.firstTryQuote);
  const lines = c.lines.map((l, i) => (i === 0 && wrong ? l.replace(/"[^"]+"/, `"${wrong}"`) : l));
  await call.files.write("/findings.md", enc(`${lines.length ? lines.join("\n") : "No findings."}\n`));
  return { outputs: { worst: c.worst >= 0 ? lines[c.worst] : "none" }, summary: `${lines.length} finding(s).` };
}
