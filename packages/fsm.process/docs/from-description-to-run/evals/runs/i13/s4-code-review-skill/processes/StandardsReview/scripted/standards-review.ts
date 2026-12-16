// Stand-in for ReviewStandards: findings per repository case (repos/<case>, the input the real agent also reads),
// a first wrong report where the case has one ("first"), the fixed one after a check sent it back.
import judgments from "./judgments.json";

type Call = { prompt: string; inputs: Record<string, any>; files: { write(p: string, c: Iterable<Uint8Array>): Promise<void> } };
type Judgment = { report: string[]; first?: string[]; worst: string };

export async function ReviewStandards(call: Call) {
  const name = String(call.inputs.repo ?? "").replace(/\/+$/, "").split("/").pop() ?? "";
  const j = (judgments as Record<string, Judgment>)[name];
  if (!j) throw new Error(`repository ${call.inputs.repo} cannot be read`);
  const revisit = /## How the previous visit ended/.test(call.prompt);
  const lines = !revisit && j.first ? j.first : j.report;
  await call.files.write("/standards.md", [new TextEncoder().encode(lines.join("\n") + "\n")]);
  return { outputs: { worst: j.worst }, summary: `${lines.length} line(s)` };
}
