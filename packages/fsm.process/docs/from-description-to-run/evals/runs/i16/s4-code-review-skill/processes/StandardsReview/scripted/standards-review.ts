// StandardsReview's stand-in: judgments in a table keyed by what the real agent reads (the repository and the fixed point).
import table from "./reviews.json";

type Call = { prompt: string; inputs: Record<string, any>; files: { write(p: string, c: Iterable<Uint8Array>): Promise<void> } };
type Entry = { report: string; count: number; worst: string; first?: { report: string; count: number }; always?: boolean };

export async function Review(call: Call) {
  const repo = String(call.inputs.repo ?? "").split("/").filter(Boolean).pop();
  const key = `${repo} ${String(call.inputs.fixedPoint ?? "").trim()}`;
  const e = (table as Record<string, Entry>)[key];
  if (!e) throw new Error(`no diff to review for ${key}`);
  const reason = /## How the previous visit ended\n\n(.*)/.exec(call.prompt)?.[1] ?? "";
  // A first draft breaking the form (e.first), fixed after the check's reason; e.always: broken every time (the bound).
  const use = e.first && (e.always || !reason.startsWith("Check:")) ? e.first : e;
  await call.files.write("/report.md", [new TextEncoder().encode(use.report)]);
  return { outputs: { findingCount: use.count, worst: e.worst }, summary: `${use.count} finding(s).` };
}
