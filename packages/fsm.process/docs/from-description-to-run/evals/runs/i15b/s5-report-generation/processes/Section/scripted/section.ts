// Section's stand-ins: the writer (Draft) and the reviewer (Review).
// Judgments keyed by the section's heading (from the outline, which the stand-in outline derives from the question).
type Call = {
  prompt: string;
  inputs: Record<string, any>;
  files: { read(p: string): AsyncIterable<Uint8Array>; write(p: string, c: Iterable<Uint8Array>): Promise<void> };
};
const text = async (chunks: AsyncIterable<Uint8Array>) => {
  let s = "";
  const d = new TextDecoder();
  try {
    for await (const c of chunks) s += d.decode(c, { stream: true });
  } catch {
    return "";
  }
  return s;
};
const enc = (s: string) => [new TextEncoder().encode(s)];
const reasonOf = (prompt: string) => /## How the previous visit ended\n\n([\s\S]*?)\n\nThis is why/.exec(prompt)?.[1];

/** Writer: a heading written wrong on the first try, or always. */
const WRONG_HEADING_ONCE = new Set(["Who owns the batch jobs"]);
const WRONG_HEADING_ALWAYS = new Set(["What is in the sealed archive"]);
/** Reviewer: fix rounds it asks for (Infinity: it never accepts), and a verdict out of range once. */
const FIX_ROUNDS: Record<string, number> = {
  "Why is it slow": 1,
  "How do we replace it": Number.POSITIVE_INFINITY,
};
const INVALID_VERDICT_ONCE = new Set(["When can we start"]);
const NOTES = [
  (s: any, a: string) => `- Explain "${s.bullets[0]}" in terms ${a} use`,
  (s: any) => `- Give an example for "${s.bullets[1] ?? s.bullets[0]}"`,
  (_: any, a: string) => `- Cut the jargon ${a} would not know`,
];

export async function Draft(call: Call) {
  const sec = call.inputs.section as { index: number; heading: string; bullets: string[]; question?: string };
  const audience: string = call.inputs.audience;
  const reason = reasonOf(call.prompt);
  const current = await text(call.files.read("/section.md"));
  const head = `## ${sec.heading}`;
  let out: string;
  if (WRONG_HEADING_ALWAYS.has(sec.heading) || (WRONG_HEADING_ONCE.has(sec.heading) && !reason)) {
    out = `# ${sec.heading}\n\nA first draft for ${audience}.\n`;
  } else if (typeof call.inputs.previous === "string" && call.inputs.changes) {
    const prev = call.inputs.previous.trimEnd();
    const line = prev.includes(`Changed as asked: ${call.inputs.changes}`)
      ? `As asked again: ${call.inputs.changes}`
      : `Changed as asked: ${call.inputs.changes}`;
    out = `${prev}\n\n${line}\n`;
  } else if (current.startsWith(`${head}\n`) && Array.isArray(call.inputs.reviewNotes) && reason && !reason.startsWith("Check:")) {
    const notes = (call.inputs.reviewNotes as string[]).join("; ");
    out = `${current.trimEnd()}\n\n${current.includes(`Revised for: ${notes}`) ? "Revised again for" : "Revised for"}: ${notes}\n`;
  } else {
    out = [head, "", `This section answers: ${sec.question ?? sec.heading}`, "", ...sec.bullets.map((b) => `For ${audience}: ${b}.`), ""].join("\n");
  }
  await call.files.write("/section.md", enc(out));
  return { outputs: {}, summary: `wrote ${sec.heading}` };
}

export async function Review(call: Call) {
  const sec = call.inputs.section as { heading: string; bullets: string[] };
  const audience: string = call.inputs.audience;
  const reason = reasonOf(call.prompt);
  const draft = await text(call.files.read("/section.md"));
  const revisions = draft.split("\n").filter((l) => /^Revised/.test(l)).length;
  if (INVALID_VERDICT_ONCE.has(sec.heading) && !reason?.startsWith("Check:"))
    return { outputs: { verdict: "maybe", notes: "" }, summary: "unsure" };
  const wanted = FIX_ROUNDS[sec.heading] ?? 0;
  if (revisions < wanted) {
    const note = NOTES[Math.min(revisions, NOTES.length - 1)](sec, audience);
    return { outputs: { verdict: "fix", notes: note }, summary: "fix" };
  }
  return { outputs: { verdict: "accept", notes: "" }, summary: "accept" };
}
