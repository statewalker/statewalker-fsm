// Section's scripted stand-ins: the writer and the reviewer. Judgments are keyed by the section's
// heading (an input the real agents read too): see WRITER and REVIEWER.
type Call = {
  prompt: string;
  inputs: Record<string, any>;
  files: { read(p: string): AsyncIterable<Uint8Array>; write(p: string, c: Iterable<Uint8Array>): Promise<void> };
};
const enc = (s: string) => [new TextEncoder().encode(s)];

/** Headings the writer cannot write (it stops without section.md). */
const WRITER: Record<string, "fails"> = { "What failed in the ledger": "fails" };
/** Headings the reviewer always sends back, or answers once with an unusable verdict. */
const REVIEWER: Record<string, "alwaysFix" | "unclearOnce"> = {
  "How do we roll back a release": "alwaysFix",
  "What does the cache cost": "unclearOnce",
};

const reasonOf = (prompt: string) => /## How the previous visit ended\n\n([\s\S]*?)\n\n/.exec(prompt)?.[1];

export async function Draft(call: Call) {
  const { heading, bullets, audience, changes, previous } = call.inputs as {
    heading: string; bullets: string[]; audience: string; changes?: string; previous?: string;
  };
  if (WRITER[heading] === "fails") return { outputs: {}, summary: "Could not write the section." };
  const reason = reasonOf(call.prompt);
  const lines = bullets.map((b) => `**${b}.** For ${audience}: this part of "${heading}" explains it plainly.`);
  if (changes) lines.unshift(`Revised as requested: ${changes}`);
  if (reason && !changes) lines.push(`Fixed after review: ${reason.split("\n")[0]}`);
  if (previous && changes) lines.push(`(Earlier version had ${previous.split("\n").filter(Boolean).length} paragraphs.)`);
  await call.files.write("/section.md", enc(lines.join("\n\n") + "\n"));
  return { outputs: {}, summary: `Wrote ${heading}.` };
}

export function Review(call: Call) {
  const { heading } = call.inputs as { heading: string };
  const reason = reasonOf(call.prompt) ?? "";
  const kase = REVIEWER[heading];
  if (kase === "alwaysFix") return { outputs: { verdict: "fix", notes: "Add a worked rollback example for the audience." }, summary: "fix" };
  if (kase === "unclearOnce" && !/verdict must be/.test(reason)) return { outputs: { verdict: "looks good", notes: "" }, summary: "unclear" };
  return { outputs: { verdict: "accept", notes: "" }, summary: "accept" };
}
