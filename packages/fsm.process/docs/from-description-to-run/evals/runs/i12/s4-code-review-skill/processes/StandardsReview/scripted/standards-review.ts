// The stand-in of StandardsReview/Review: one documented-standard violation citing the first
// standards document, one baseline smell as a judgement call. cases.json keys the fake
// repositories whose review goes wrong (by the repository's last path segment).
import cases from "./cases.json";

type Call = { prompt: string; inputs: Record<string, any>; files: { write(p: string, c: Iterable<Uint8Array>): Promise<void> } };
const enc = (s: string) => [new TextEncoder().encode(s)];

export async function Review(call: Call) {
  const name = String(call.inputs.repo ?? "").split("/").filter(Boolean).pop() ?? "";
  const mode = (cases as Record<string, string>)[name];
  if (mode === "noReport") return { outputs: { findings: 0, worst: "none" }, summary: "The diff could not be read." };
  const again = /## How the previous visit ended/.test(call.prompt);
  const wrong = mode === "alwaysWrong" || (mode === "wrongOnce" && !again);
  const sources: string[] = call.inputs.standardsSources ?? [];
  const src = sources[0] ?? "CONTRIBUTING.md";
  const hard = [`- \`src/lib\`: the change adds code against the project's rules (standard: ${src} — "the first rule it states")`];
  if (wrong) hard.push("- Duplicated Code: the same filter shape appears in two hunks");
  const judgement = ["- possible Mysterious Name: a new function name does not say what it does"];
  const text = ["### Hard violations", "", ...hard, "", "### Judgement calls", "", ...judgement, ""].join("\n");
  await call.files.write("/report.md", enc(text));
  const findings = hard.length + judgement.length;
  return { outputs: { findings, worst: `src/lib breaks a rule of ${src}` }, summary: `${findings} findings` };
}
