// The stand-in of SpecReview/Review: one partial requirement quoting the spec's first listed
// line. cases.json keys the fake repositories whose review misquotes the spec.
import cases from "./cases.json";

type Call = { prompt: string; inputs: Record<string, any>; files: { write(p: string, c: Iterable<Uint8Array>): Promise<void> } };
const enc = (s: string) => [new TextEncoder().encode(s)];

export async function Review(call: Call) {
  const name = String(call.inputs.repo ?? "").split("/").filter(Boolean).pop() ?? "";
  const mode = (cases as Record<string, string>)[name];
  const again = /## How the previous visit ended/.test(call.prompt);
  const wrong = mode === "alwaysWrong" || (mode === "wrongOnce" && !again);
  const first = String(call.inputs.spec ?? "").split("\n").map((l) => l.replace(/^\s*[-*]\s+/, "").trim()).find((l) => l && !l.startsWith("#")) ?? "";
  const quote = wrong ? "The service must never be slow." : first;
  const text = [
    "### Missing or partial", "", `- The change covers this requirement only in part — spec: "${quote}"`, "",
    "### Not asked for", "", "None.", "",
    "### Looks wrong", "", "None.", "",
  ].join("\n");
  await call.files.write("/report.md", enc(text));
  return { outputs: { findings: 1, worst: `Partly done: ${first.replace(/\.$/, "")}` }, summary: "1 finding" };
}
