// StandardsReview's stand-in: its judgments sit in a table keyed by the repository's last path segment (what it reads).
// A case may mark a smell hard on the first try (fixed after the check's reason), or always.
import table from "./standards.json";

type Call = { prompt: string; inputs: Record<string, any>; files: { write(p: string, c: Iterable<Uint8Array>): Promise<void> } };
type Case = { lines: string[]; worst: number; firstTryHard?: number; alwaysHard?: number };
const enc = (s: string) => [new TextEncoder().encode(s)];

export async function Review(call: Call) {
  const name = String(call.inputs.repo ?? "").replace(/\/+$/, "").split("/").pop() ?? "";
  const c = (table as Record<string, Case>)[name];
  if (!c) throw new Error(`${call.inputs.diffCommand} failed: no such repository`);
  const reason = /## How the previous visit ended\n\n(.*)/.exec(call.prompt)?.[1];
  const hard = c.alwaysHard ?? (reason?.startsWith("Check:") ? undefined : c.firstTryHard);
  const lines = c.lines.map((l, i) => (i === hard ? l.replace("- judgement: ", "- hard: ") : l));
  await call.files.write("/findings.md", enc(`${lines.length ? lines.join("\n") : "No findings."}\n`));
  return { outputs: { worst: c.worst >= 0 ? lines[c.worst] : "none" }, summary: `${lines.length} finding(s).` };
}
