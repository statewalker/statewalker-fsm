// Scripted stand-ins of the Section agents. Their judgments, keyed by what they read:
// - the writer's first draft leaves out a bullet about "figures" (the reviewer asks for it);
// - the writer, on a first draft of a "Background" heading, uses "## Introduction" (the check sends it back);
// - the writer never gives risks a percentage, and the reviewer asks for one on every "Risks" section;
// - the reviewer, on the first review of a "Timeline" section, answers "revise" (not a verdict).
type Call = {
  prompt: string;
  inputs: Record<string, any>;
  files: { read(p: string): AsyncIterable<Uint8Array>; write(p: string, c: Iterable<Uint8Array>): Promise<void> };
};
const text = async (chunks: AsyncIterable<Uint8Array>) => {
  let s = "";
  const d = new TextDecoder();
  for await (const c of chunks) s += d.decode(c, { stream: true });
  return s;
};
const reasonOf = (prompt: string) => /## How the previous visit ended\n\n(.*)/.exec(prompt)?.[1];

export async function Write(call: Call) {
  const { heading, audience, previous, changes } = call.inputs;
  const bullets: string[] = call.inputs.bullets ?? [];
  const reason = reasonOf(call.prompt);
  let body: string;
  if (previous && changes) {
    body = `${String(previous).trim()}\n\nChanged as asked: ${changes}\n`;
  } else {
    const firstDraft = reason === undefined;
    const covered = bullets.filter((b) => !(firstDraft && /figures/i.test(b)));
    const title = firstDraft && /background/i.test(heading) ? "Introduction" : heading;
    // A revision keeps the earlier revisions' notes and adds this one (it reads its previous draft).
    const before = firstDraft ? "" : await text(call.files.read("/section.md")).catch(() => "");
    const revisions = before.split("\n").filter((l) => l.startsWith("Revised: "));
    if (reason) revisions.push(`Revised: ${reason}`);
    body = `## ${title}\n\n${[...covered.map((b) => `${b}: explained for ${audience}.`), ...revisions].join("\n\n")}\n`;
  }
  await call.files.write("/section.md", [new TextEncoder().encode(body)]);
  const summary = reason ? `Revised after: ${reason}` : previous ? `Changed as asked: ${changes}` : "First draft";
  return { outputs: { summary }, summary };
}

export async function Review(call: Call) {
  const { heading } = call.inputs;
  const bullets: string[] = call.inputs.bullets ?? [];
  const reason = reasonOf(call.prompt);
  const section = await text(call.files.read("/section.md"));
  if (/timeline/i.test(heading) && reason === undefined) return { outputs: { verdict: "revise", notes: "" }, summary: "revise" };
  const fixes = bullets.filter((b) => !section.toLowerCase().includes(b.toLowerCase())).map((b) => `Cover: ${b}`);
  if (/risks/i.test(heading) && !section.includes("%")) fixes.push("Give each risk a likelihood in percent");
  return fixes.length
    ? { outputs: { verdict: "fix", notes: fixes.join("\n") }, summary: `fix: ${fixes.join("; ")}` }
    : { outputs: { verdict: "accept", notes: "" }, summary: "accept" };
}
